//! Botdesk's page in a `WKWebView`, hosted in Rune's layout through a [`NativeView`].
//!
//! The page gets `window.botdesk.pickFolder` (see `ui/botdesk/desktop.ts`). Links to other sites
//! open in the user's browser, and the page stays on Botdesk's own origin.

use std::cell::RefCell;
use std::collections::HashMap;

use block2::RcBlock;
use objc2::rc::Retained;
use objc2::runtime::{AnyObject, ProtocolObject};
use objc2::{DefinedClass, MainThreadMarker, MainThreadOnly, define_class, msg_send};
use objc2_app_kit::{NSAutoresizingMaskOptions, NSView};
use objc2_foundation::{NSError, NSObject, NSObjectProtocol, NSString, NSURL, NSURLRequest};
use objc2_web_kit::{
    WKContentWorld, WKFrameInfo, WKNavigation, WKNavigationAction, WKNavigationActionPolicy,
    WKNavigationDelegate, WKScriptMessage, WKScriptMessageHandlerWithReply, WKUIDelegate,
    WKUserContentController, WKUserScript, WKUserScriptInjectionTime, WKWebView,
    WKWebViewConfiguration, WKWindowFeatures,
};
use rune::NativeView;
use rune::raw_window_handle::{HasWindowHandle, RawWindowHandle};

/// What the page asks of the app.
pub enum Ask {
    /// `pickFolder`: answer with [`Page::answer`] and the same `id`.
    PickFolder {
        id: u64,
        default_path: Option<String>,
    },
    /// A link to another site, to open in the user's browser.
    OpenOutside(String),
}

/// The script message handler's name: the page posts to `window.webkit.messageHandlers.botdesk`.
const HANDLER: &str = "botdesk";

/// The page's `window.botdesk`, for `ui/botdesk/desktop.ts`.
const BRIDGE: &str = r#"
(() => {
  const post = (message) => window.webkit.messageHandlers.botdesk.postMessage(JSON.stringify(message));
  Object.defineProperty(window, "botdesk", {
    value: Object.freeze({
      pickFolder: async (defaultPath) =>
        (await post({ kind: "pickFolder", defaultPath: typeof defaultPath === "string" ? defaultPath : null })) ?? undefined,
    }),
  });
})();
"#;

type Reply = RcBlock<dyn Fn(*mut AnyObject, *mut NSString)>;

thread_local! {
    /// The page's questions that wait for an answer, by id. Blocks stay on the main thread.
    static WAITING: RefCell<(u64, HashMap<u64, Reply>)> = RefCell::new((0, HashMap::new()));
}

pub struct Ivars {
    origin: String,
    ask: Box<dyn Fn(Ask)>,
    /// The last page logged as shown, so a reload of it is not logged again.
    shown: RefCell<String>,
}

define_class!(
    #[unsafe(super(NSObject))]
    #[thread_kind = MainThreadOnly]
    #[name = "BotdeskPageDelegate"]
    #[ivars = Ivars]
    struct Delegate;

    unsafe impl NSObjectProtocol for Delegate {}

    unsafe impl WKScriptMessageHandlerWithReply for Delegate {
        #[unsafe(method(userContentController:didReceiveScriptMessage:replyHandler:))]
        fn did_receive(
            &self,
            _controller: &WKUserContentController,
            message: &WKScriptMessage,
            reply: &block2::DynBlock<dyn Fn(*mut AnyObject, *mut NSString)>,
        ) {
            let frame = unsafe { message.frameInfo() };
            if !self.is_own_main_frame(&frame) {
                return refuse(reply, "Only Botdesk's page picks folders.");
            }
            let body = unsafe { message.body() };
            let Some(text) = body.downcast_ref::<NSString>().map(NSString::to_string) else {
                return refuse(reply, "Botdesk expected its bridge's message.");
            };
            let json: serde_json::Value = serde_json::from_str(&text).unwrap_or_default();
            match json["kind"].as_str() {
                Some("pickFolder") => {
                    let id = WAITING.with_borrow_mut(|(next, waiting)| {
                        *next += 1;
                        waiting.insert(*next, reply.copy());
                        *next
                    });
                    let default_path = json["defaultPath"].as_str().map(str::to_owned);
                    (self.ivars().ask)(Ask::PickFolder { id, default_path });
                }
                _ => refuse(reply, "Botdesk does not know that message."),
            }
        }
    }

    unsafe impl WKNavigationDelegate for Delegate {
        #[unsafe(method(webView:didFinishNavigation:))]
        fn did_finish(&self, web_view: &WKWebView, _navigation: Option<&WKNavigation>) {
            let url = unsafe { web_view.URL() }
                .and_then(|url| url.absoluteString())
                .map(|s| s.to_string());
            let url = url.unwrap_or_default();
            if *self.ivars().shown.borrow() != url {
                println!("Botdesk shows {url}");
                self.ivars().shown.replace(url);
            }
        }

        #[unsafe(method(webView:didFailProvisionalNavigation:withError:))]
        fn did_fail_provisional(
            &self,
            _web_view: &WKWebView,
            _navigation: Option<&WKNavigation>,
            error: &NSError,
        ) {
            eprintln!(
                "Botdesk could not load its page: {}",
                error.localizedDescription()
            );
        }

        #[unsafe(method(webView:didFailNavigation:withError:))]
        fn did_fail(
            &self,
            _web_view: &WKWebView,
            _navigation: Option<&WKNavigation>,
            error: &NSError,
        ) {
            eprintln!("Botdesk's page failed: {}", error.localizedDescription());
        }

        /// WebKit runs the page in a process of its own. When that one dies the view goes blank,
        /// so Botdesk loads the page again.
        #[unsafe(method(webViewWebContentProcessDidTerminate:))]
        fn content_process_died(&self, web_view: &WKWebView) {
            eprintln!("Botdesk's page stopped, and loads again");
            unsafe { web_view.reload() };
        }

        #[unsafe(method(webView:decidePolicyForNavigationAction:decisionHandler:))]
        fn decide_policy(
            &self,
            _web_view: &WKWebView,
            action: &WKNavigationAction,
            decide: &block2::DynBlock<dyn Fn(WKNavigationActionPolicy)>,
        ) {
            let main_frame =
                unsafe { action.targetFrame() }.is_some_and(|frame| unsafe { frame.isMainFrame() });
            let url = unsafe { action.request().URL() };
            if !main_frame || url.as_deref().is_some_and(|url| self.is_own(url)) {
                return decide.call((WKNavigationActionPolicy::Allow,));
            }
            decide.call((WKNavigationActionPolicy::Cancel,));
            if let Some(url) = url {
                self.open_outside(&url);
            }
        }
    }

    unsafe impl WKUIDelegate for Delegate {
        /// `target="_blank"` and `window.open`: Botdesk's own pages open in its window, others in
        /// the user's browser. Botdesk never opens a second web view.
        #[unsafe(method_id(webView:createWebViewWithConfiguration:forNavigationAction:windowFeatures:))]
        fn create_web_view(
            &self,
            web_view: &WKWebView,
            _configuration: &WKWebViewConfiguration,
            action: &WKNavigationAction,
            _features: &WKWindowFeatures,
        ) -> Option<Retained<WKWebView>> {
            let request = unsafe { action.request() };
            if let Some(url) = request.URL() {
                if self.is_own(&url) {
                    unsafe { web_view.loadRequest(&request) };
                } else {
                    self.open_outside(&url);
                }
            }
            None
        }
    }
);

impl Delegate {
    fn is_own(&self, url: &NSURL) -> bool {
        origin(url).is_some_and(|o| o == self.ivars().origin)
    }

    fn is_own_main_frame(&self, frame: &WKFrameInfo) -> bool {
        let main_frame = unsafe { frame.isMainFrame() };
        main_frame && unsafe { frame.request().URL() }.is_some_and(|url| self.is_own(&url))
    }

    fn open_outside(&self, url: &NSURL) {
        let Some(text) = url.absoluteString().map(|s| s.to_string()) else {
            return;
        };
        let scheme = url.scheme().map(|s| s.to_string().to_ascii_lowercase());
        if matches!(scheme.as_deref(), Some("http" | "https" | "mailto")) {
            (self.ivars().ask)(Ask::OpenOutside(text));
        }
    }
}

fn refuse(reply: &block2::DynBlock<dyn Fn(*mut AnyObject, *mut NSString)>, why: &str) {
    let why = NSString::from_str(why);
    reply.call((std::ptr::null_mut(), Retained::as_ptr(&why).cast_mut()));
}

/// `scheme://host[:port]`, as a browser writes an origin, for http and https URLs.
fn origin(url: &NSURL) -> Option<String> {
    let scheme = url.scheme()?.to_string().to_ascii_lowercase();
    if scheme != "http" && scheme != "https" {
        return None;
    }
    let host = url.host()?.to_string().to_ascii_lowercase();
    let port: Option<i64> = url.port().map(|n| n.integerValue() as i64);
    let default = if scheme == "http" { 80 } else { 443 };
    Some(match port.filter(|&p| p != default) {
        Some(port) => format!("{scheme}://{host}:{port}"),
        None => format!("{scheme}://{host}"),
    })
}

/// The web view, inside the container of a [`NativeView`].
pub struct Page {
    web_view: Retained<WKWebView>,
    _delegate: Retained<Delegate>,
}

impl Page {
    /// Puts a web view in `slot`, for pages of `origin` (`http://localhost:4472`). It shows nothing
    /// until [`Page::load`]. Main thread only.
    pub fn new(slot: &NativeView, origin: &str, ask: impl Fn(Ask) + 'static) -> Option<Page> {
        let mtm = MainThreadMarker::new()?;
        let RawWindowHandle::AppKit(handle) = slot.window_handle().ok()?.as_raw() else {
            return None;
        };
        // SAFETY: the handle is the NSView Rune keeps for `slot`, alive as long as `slot` is.
        let host: &NSView = unsafe { handle.ns_view.cast().as_ref() };

        let delegate = Delegate::alloc(mtm).set_ivars(Ivars {
            origin: origin.to_owned(),
            ask: Box::new(ask),
            shown: RefCell::default(),
        });
        let delegate: Retained<Delegate> = unsafe { msg_send![super(delegate), init] };

        unsafe {
            let config = WKWebViewConfiguration::new(mtm);
            let content = config.userContentController();
            let script = WKUserScript::initWithSource_injectionTime_forMainFrameOnly(
                WKUserScript::alloc(mtm),
                &NSString::from_str(BRIDGE),
                WKUserScriptInjectionTime::AtDocumentStart,
                true,
            );
            content.addUserScript(&script);
            content.addScriptMessageHandlerWithReply_contentWorld_name(
                ProtocolObject::from_ref(&*delegate),
                &WKContentWorld::pageWorld(mtm),
                &NSString::from_str(HANDLER),
            );

            let web_view = WKWebView::initWithFrame_configuration(
                WKWebView::alloc(mtm),
                host.bounds(),
                &config,
            );
            web_view.setAutoresizingMask(
                NSAutoresizingMaskOptions::ViewWidthSizable
                    | NSAutoresizingMaskOptions::ViewHeightSizable,
            );
            // Safari's Develop menu, and Inspect Element in the page's context menu.
            web_view.setInspectable(true);
            web_view.setNavigationDelegate(Some(ProtocolObject::from_ref(&*delegate)));
            web_view.setUIDelegate(Some(ProtocolObject::from_ref(&*delegate)));
            host.addSubview(&web_view);
            Some(Page {
                web_view,
                _delegate: delegate,
            })
        }
    }

    pub fn load(&self, url: &str) {
        let Some(url) = NSURL::URLWithString(&NSString::from_str(url)) else {
            return;
        };
        unsafe {
            self.web_view
                .loadRequest(&NSURLRequest::requestWithURL(&url))
        };
    }

    pub fn reload(&self) {
        unsafe { self.web_view.reload() };
    }

    /// Answers the page's `pickFolder` with the folder the user chose, or `undefined`.
    pub fn answer(id: u64, folder: Option<&str>) {
        let Some(reply) = WAITING.with_borrow_mut(|(_, waiting)| waiting.remove(&id)) else {
            return;
        };
        match folder {
            Some(folder) => {
                let folder = NSString::from_str(folder);
                reply.call((
                    Retained::as_ptr(&folder).cast::<AnyObject>().cast_mut(),
                    std::ptr::null_mut(),
                ));
            }
            None => reply.call((std::ptr::null_mut(), std::ptr::null_mut())),
        }
    }
}

/// Brings forward a Botdesk that already runs, and says whether there was one.
///
/// `rune::single_instance` lets every process inside an app bundle run, since Launch Services
/// keeps a second one from starting. `pnpm start` runs the bundle's binary itself, so a second
/// `pnpm start` would start a second server on the same ports.
pub fn activate_running(app_id: &str) -> bool {
    use objc2_app_kit::{NSApplicationActivationOptions, NSRunningApplication};
    let own = std::process::id() as libc::pid_t;
    let running =
        NSRunningApplication::runningApplicationsWithBundleIdentifier(&NSString::from_str(app_id));
    let other = running
        .iter()
        .find(|app| app.processIdentifier() != own && !app.isTerminated());
    other.is_some_and(|app| {
        app.activateWithOptions(NSApplicationActivationOptions::ActivateAllWindows);
        true
    })
}
