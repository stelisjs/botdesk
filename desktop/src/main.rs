//! Botdesk's window. It starts the Stelis server, shows its page, and stops the server before it
//! quits. On macOS the page is in a `WKWebView` inside the window. Elsewhere the window says where
//! the page is and opens it in the user's browser.

mod server;
#[cfg(target_os = "macos")]
mod webview;

use std::path::PathBuf;

use rune::tok::{self, Family, space, type_};
use rune::{
    App, AppHandle, AppSpec, Color, Cx, El, FileDialogOptions, MenuItem, NativeView, QuitResponse,
    ScrollSpec, Shortcut, Tx, col, el, row, text,
};

use server::{News, Server};

const NAME: &str = "Botdesk";
const APP_ID: &str = "com.stelisjs.botdesk";

enum Screen {
    /// The server starts, and its page does not answer yet.
    Starting,
    /// The server's page, which is the whole window.
    Page,
    /// What the server printed, under a heading that says why the window shows it.
    Output { heading: String, output: String },
}

struct Desk {
    screen: Screen,
    ui_url: String,
    server: Server,
    quitting: bool,
    /// The place of the page in Rune's layout.
    slot: NativeView,
    #[cfg(target_os = "macos")]
    page: Option<webview::Page>,
}

impl Desk {
    fn hear(&mut self, news: News, tx: &mut Tx) {
        match news {
            News::Answers => self.show_page(tx),
            News::Slow => {
                if matches!(self.screen, Screen::Starting) && self.server.running() {
                    let heading = format!("{NAME} does not answer on {} yet", self.ui_url);
                    self.show_output(heading);
                }
            }
            News::Ended => {
                if self.quitting {
                    tx.quit();
                } else {
                    self.show_output(format!("The {NAME} server stopped"));
                }
            }
        }
    }

    fn show_page(&mut self, tx: &mut Tx) {
        self.screen = Screen::Page;
        #[cfg(target_os = "macos")]
        if let Some(page) = &self.page {
            page.load(&self.ui_url);
        }
        #[cfg(not(target_os = "macos"))]
        {
            println!("{NAME} opens {} in the browser", self.ui_url);
            let _ = tx.open_url(&self.ui_url);
        }
        #[cfg(target_os = "macos")]
        let _ = tx;
    }

    fn show_output(&mut self, heading: String) {
        println!("{NAME} shows the server's output");
        self.screen = Screen::Output {
            heading,
            output: self.server.output(),
        };
    }

    fn reload(&mut self, tx: &mut Tx) {
        match self.screen {
            #[cfg(target_os = "macos")]
            Screen::Page => {
                if let Some(page) = &self.page {
                    page.reload();
                }
            }
            #[cfg(not(target_os = "macos"))]
            Screen::Page => {
                let _ = tx.open_url(&self.ui_url);
            }
            _ => {}
        }
        let _ = tx;
    }

    #[cfg(target_os = "macos")]
    fn answer(&mut self, ask: webview::Ask, tx: &mut Tx) {
        match ask {
            webview::Ask::OpenOutside(url) => {
                if let Err(err) = tx.open_url(&url) {
                    eprintln!("{NAME} could not open {url}: {err}");
                }
            }
            webview::Ask::PickFolder { id, default_path } => {
                let options = FileDialogOptions {
                    directory: default_path.map(PathBuf::from),
                    ..FileDialogOptions::default()
                };
                tx.open_folder(options, move |_: &mut Desk, chosen, _: &mut Tx| {
                    let chosen = chosen.ok().flatten();
                    webview::Page::answer(id, chosen.as_deref().and_then(|p| p.to_str()));
                });
            }
        }
    }
}

/// Stops the server before the app quits, as long as it runs.
fn on_quit_request(s: &mut Desk, _: &mut Tx) -> QuitResponse {
    if !s.server.running() {
        return QuitResponse::Quit;
    }
    if !s.quitting {
        s.quitting = true;
        s.server.stop();
    }
    QuitResponse::Defer
}

fn on_quit(s: &mut Desk, _: &mut Tx) {
    s.server.kill();
}

/// The height of a standard macOS title bar, in points.
const TITLEBAR: f32 = 28.0;

/// The page's background (`--background` in `ui/botdesk/botdesk.css`) and text colour, so the
/// title bar reads as part of it.
fn page_colors() -> (Color, Color) {
    (Color::srgb(0xf5f5f5), Color::srgb(0x1c1c1c))
}

fn view(s: &Desk, cx: &mut Cx<Desk>) -> El {
    let t = tok::theme(cx.system_dark());
    let (fill, ink) = match s.screen {
        Screen::Page if cfg!(target_os = "macos") => page_colors(),
        _ => (t.bg, t.text),
    };
    let content = screen(s, cx).grow(1.0).min_h(0.0).w_full();
    // Rune draws the content under a transparent title bar, where only `.window_drag()` moves the
    // window, and the web view would take the presses there. So the title bar is Rune's.
    if cx.is_full_screen() || !cfg!(target_os = "macos") {
        return col()
            .key("window")
            .w_full()
            .h_full()
            .fill(fill)
            .child(content);
    }
    let titlebar = row()
        .key("titlebar")
        .w_full()
        .h(TITLEBAR)
        .px(cx.titlebar_inset())
        .center()
        .window_drag()
        .child(text(NAME).font(type_::TITLE).color(ink).a11y_hidden());
    col()
        .key("window")
        .w_full()
        .h_full()
        .fill(fill)
        .child(titlebar)
        .child(content)
}

fn screen(s: &Desk, cx: &mut Cx<Desk>) -> El {
    let t = tok::theme(cx.system_dark());
    match &s.screen {
        Screen::Starting => col().key("starting").w_full().center().fill(t.bg).child(
            text(format!("Starting {NAME}…"))
                .font(type_::BODY)
                .color(t.text_secondary),
        ),
        Screen::Page if cfg!(target_os = "macos") => el().key("page").w_full().native_view(&s.slot),
        Screen::Page => col()
            .key("in-browser")
            .w_full()
            .center()
            .gap(space::S3)
            .fill(t.bg)
            .child(
                text(format!("{NAME} is open in your browser at {}", s.ui_url))
                    .font(type_::BODY)
                    .color(t.text),
            )
            .child(
                row()
                    .key("open")
                    .role("button")
                    .label("Open it again")
                    .focusable(true)
                    .h(28.0)
                    .px(space::S3)
                    .center()
                    .radius(tok::radius::SM)
                    .fill(t.control_off)
                    .hover(t.hover)
                    .press(t.press)
                    .on_press(|s: &mut Desk, tx: &mut Tx| s.reload(tx))
                    .child(
                        text("Open it again")
                            .font(type_::LABEL)
                            .color(t.text)
                            .a11y_hidden(),
                    ),
            ),
        Screen::Output { heading, output } => col().key("output-page").w_full().fill(t.bg).child(
            col()
                .key("output")
                .grow(1.0)
                .min_h(0.0)
                .scroll(ScrollSpec::default())
                .px(space::S6)
                .py(space::S6)
                .gap(space::S3)
                .child(
                    text(heading.as_str())
                        .role("heading")
                        .font(tok::TextStyle::new(16.0, 600.0))
                        .color(t.text),
                )
                .child(
                    text(output.as_str())
                        .font(type_::BODY.family(Family::SystemMono))
                        .color(t.text)
                        .wrap()
                        .selectable(true),
                ),
        ),
    }
}

/// The folder Botdesk's code is in: `BOTDESK_DIR`, or the one this binary was built from. So the
/// app follows the code there, and works on this machine only.
fn project_dir() -> PathBuf {
    std::env::var_os("BOTDESK_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from(env!("CARGO_MANIFEST_DIR")).join(".."))
}

/// Quits as the app menu's Quit does on SIGINT and SIGTERM, so the server stops with the app.
fn quit_on_signals(handle: AppHandle<Desk>) {
    use signal_hook::consts::{SIGINT, SIGTERM};
    let Ok(mut signals) = signal_hook::iterator::Signals::new([SIGINT, SIGTERM]) else {
        return;
    };
    std::thread::spawn(move || {
        for _ in signals.forever() {
            handle.update(|_, tx| tx.request_quit());
        }
    });
}

fn main() {
    rune::set_app_id(APP_ID);
    // One Botdesk at a time: the second brings the first one's window forward.
    if !rune::is_headless() && !rune::single_instance(APP_ID) {
        return;
    }
    #[cfg(target_os = "macos")]
    if webview::activate_running(APP_ID) {
        println!("{NAME} already runs, and comes forward");
        return;
    }
    let ui_url = format!(
        "http://localhost:{}",
        std::env::var("BOTDESK_UI_PORT").unwrap_or_else(|_| "4472".into())
    );

    let spec = AppSpec::<Desk> {
        min_size: Some((640.0, 420.0)),
        // `botdesk --snap out.png --scene page` renders a screen without a server.
        scenes: &[
            ("page", |s: &mut Desk| s.screen = Screen::Page),
            ("output", |s: &mut Desk| {
                s.screen = Screen::Output {
                    heading: format!("The {NAME} server stopped"),
                    output:
                        "stelis server    http://localhost:4470\n\nThe server exited with code 1."
                            .into(),
                }
            }),
        ],
        ..AppSpec::new(
            NAME,
            (1280.0, 860.0),
            || unreachable!("App::init makes the state"),
            view,
        )
    };
    let reload = MenuItem::new("Reload", |s: &mut Desk, tx: &mut Tx| s.reload(tx))
        .id("view-reload")
        .menu("View");
    let reload = match "mod+r".parse::<Shortcut>() {
        Ok(shortcut) => reload.key_equivalent(shortcut),
        Err(_) => reload,
    };
    let app = App::new(spec)
        .menu_item(reload)
        .on_quit_request(on_quit_request)
        .on_quit(on_quit);
    let handle = app.handle();
    quit_on_signals(handle.clone());

    let server = if rune::is_headless() {
        Server::idle()
    } else {
        let handle = handle.clone();
        Server::start(&project_dir(), &ui_url, move |news| {
            handle.update(move |s, tx| s.hear(news, tx))
        })
    };

    let ready = handle.clone();
    app.init(move || Desk {
        screen: Screen::Starting,
        ui_url,
        server,
        quitting: false,
        slot: NativeView::new(),
        #[cfg(target_os = "macos")]
        page: None,
    })
    // The web view takes a while to make, so the window shows first.
    .on_ready(move |_| {
        #[cfg(target_os = "macos")]
        {
            let asks = ready.clone();
            ready.update(move |s: &mut Desk, _| {
                let ask = move |ask| asks.update(move |s: &mut Desk, tx| s.answer(ask, tx));
                s.page = webview::Page::new(&s.slot, &s.ui_url, ask);
                if matches!(s.screen, Screen::Page)
                    && let Some(page) = &s.page
                {
                    page.load(&s.ui_url);
                }
            });
        }
        #[cfg(not(target_os = "macos"))]
        let _ = &ready;
    })
    .run();
}
