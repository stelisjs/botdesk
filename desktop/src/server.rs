//! The Stelis server: Botdesk starts it, waits for its page, and stops it before it quits.

use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpStream, ToSocketAddrs};
use std::os::unix::process::CommandExt;
use std::path::Path;
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

const STOP_TIMEOUT: Duration = Duration::from_secs(10);
const SLOW_START: Duration = Duration::from_secs(30);
const OUTPUT_LIMIT: usize = 50_000;

/// What the server tells the window. Each arrives once, on a thread of the server's own.
pub enum News {
    /// The page answered, so the window can show it.
    Answers,
    /// The page did not answer within `SLOW_START`, and the server still runs.
    Slow,
    /// The server exited, or never started.
    Ended,
}

#[derive(Clone)]
pub struct Server {
    pid: Option<u32>,
    running: Arc<AtomicBool>,
    output: Arc<Mutex<String>>,
}

impl Server {
    /// Starts `stelis start` in `project_dir` with the node on the PATH, in a process group of its
    /// own, so stopping it stops the Claude Code sessions it runs as well.
    pub fn start(
        project_dir: &Path,
        ui_url: &str,
        tell: impl Fn(News) + Send + Sync + 'static,
    ) -> Server {
        let tell = Arc::new(tell);
        let output = Arc::new(Mutex::new(String::new()));
        let running = Arc::new(AtomicBool::new(true));
        let child = stelis_bin(project_dir).and_then(|bin| {
            let mut command = Command::new("node");
            command
                .arg(bin)
                .arg("start")
                .current_dir(project_dir)
                .stdin(Stdio::null())
                .stdout(Stdio::piped())
                .stderr(Stdio::piped())
                .process_group(0);
            if let Some(path) = shell_path() {
                command.env("PATH", path);
            }
            command.spawn().map_err(|err| {
                format!("Botdesk runs the server with the node on the PATH: {err}\n")
            })
        });
        let server = Server {
            pid: child.as_ref().ok().map(Child::id),
            running: Arc::clone(&running),
            output: Arc::clone(&output),
        };
        match child {
            Err(message) => {
                server.record(&message);
                server.running.store(false, Ordering::SeqCst);
                tell(News::Ended);
            }
            Ok(mut child) => {
                if let Some(out) = child.stdout.take() {
                    let server = server.clone();
                    thread::spawn(move || server.copy(out, |b| std::io::stdout().write_all(b)));
                }
                if let Some(err) = child.stderr.take() {
                    let server = server.clone();
                    thread::spawn(move || server.copy(err, |b| std::io::stderr().write_all(b)));
                }
                {
                    let server = server.clone();
                    let tell = Arc::clone(&tell);
                    thread::spawn(move || {
                        let how = match child.wait() {
                            Ok(status) => match (
                                status.code(),
                                std::os::unix::process::ExitStatusExt::signal(&status),
                            ) {
                                (Some(code), _) => format!("code {code}"),
                                (None, Some(signal)) => format!("signal {signal}"),
                                (None, None) => "no code".into(),
                            },
                            Err(err) => format!("an error: {err}"),
                        };
                        server.record(&format!("\nThe server exited with {how}.\n"));
                        server.running.store(false, Ordering::SeqCst);
                        tell(News::Ended);
                    });
                }
                {
                    let server = server.clone();
                    let tell = Arc::clone(&tell);
                    thread::spawn(move || {
                        thread::sleep(SLOW_START);
                        if server.running() {
                            tell(News::Slow);
                        }
                    });
                }
                {
                    let server = server.clone();
                    let ui_url = ui_url.to_owned();
                    thread::spawn(move || {
                        while server.running() {
                            if answers(&ui_url) {
                                tell(News::Answers);
                                return;
                            }
                            thread::sleep(Duration::from_millis(250));
                        }
                    });
                }
            }
        }
        server
    }

    /// A server that never runs, for headless renders of the window.
    pub fn idle() -> Server {
        Server {
            pid: None,
            running: Arc::new(AtomicBool::new(false)),
            output: Arc::default(),
        }
    }

    pub fn running(&self) -> bool {
        self.running.load(Ordering::SeqCst)
    }

    /// What the server printed last, without terminal colours.
    pub fn output(&self) -> String {
        let output = self.output.lock().unwrap_or_else(|e| e.into_inner());
        let text = strip_ansi(&output);
        let text = text.trim();
        if text.is_empty() {
            "The server printed nothing.".into()
        } else {
            text.into()
        }
    }

    /// Asks the server to stop, and kills its group when it has not stopped after `STOP_TIMEOUT`.
    /// `News::Ended` follows once it exits.
    pub fn stop(&self) {
        let Some(pid) = self.pid else { return };
        signal(pid as i32, libc::SIGTERM);
        let server = self.clone();
        thread::spawn(move || {
            thread::sleep(STOP_TIMEOUT);
            if server.running() {
                server.kill();
            }
        });
    }

    /// Kills the server's whole group at once.
    pub fn kill(&self) {
        if let Some(pid) = self.pid.filter(|_| self.running()) {
            signal(-(pid as i32), libc::SIGKILL);
        }
    }

    fn record(&self, text: &str) {
        let mut output = self.output.lock().unwrap_or_else(|e| e.into_inner());
        output.push_str(text);
        if output.len() > OUTPUT_LIMIT {
            let mut cut = output.len() - OUTPUT_LIMIT;
            while !output.is_char_boundary(cut) {
                cut += 1;
            }
            output.drain(..cut);
        }
    }

    /// Passes what the server prints on to this process's terminal, and keeps the end of it.
    fn copy(&self, from: impl Read, mut echo: impl FnMut(&[u8]) -> std::io::Result<()>) {
        let mut reader = BufReader::new(from);
        let mut line = Vec::new();
        while reader.read_until(b'\n', &mut line).is_ok_and(|n| n > 0) {
            let _ = echo(&line);
            self.record(&String::from_utf8_lossy(&line));
            line.clear();
        }
    }
}

fn signal(pid: i32, signal: libc::c_int) {
    // SAFETY: kill(2) takes plain integers and touches no memory of this process.
    unsafe {
        libc::kill(pid, signal);
    }
}

/// Where stelisjs's package.json says its `stelis` command is.
fn stelis_bin(project_dir: &Path) -> Result<std::path::PathBuf, String> {
    let package = project_dir.join("node_modules").join("stelisjs");
    let manifest = std::fs::read_to_string(package.join("package.json")).map_err(|err| {
        format!(
            "Botdesk finds no stelisjs in {}: {err}. Run pnpm install.\n",
            package.display()
        )
    })?;
    let json: serde_json::Value = serde_json::from_str(&manifest)
        .map_err(|err| format!("stelisjs's package.json does not parse: {err}\n"))?;
    let bin = json["bin"]["stelis"]
        .as_str()
        .ok_or("stelisjs's package.json names no stelis command.\n")?;
    Ok(package.join(bin))
}

/// Whether anything answers HTTP at `url`, which is `http://host:port`.
fn answers(url: &str) -> bool {
    let Some(authority) = url.strip_prefix("http://") else {
        return false;
    };
    let Ok(addrs) = authority.to_socket_addrs() else {
        return false;
    };
    addrs.into_iter().any(|addr| {
        let Ok(mut stream) = TcpStream::connect_timeout(&addr, Duration::from_secs(2)) else {
            return false;
        };
        let _ = stream.set_read_timeout(Some(Duration::from_secs(2)));
        let request = format!("GET / HTTP/1.1\r\nHost: {authority}\r\nConnection: close\r\n\r\n");
        let mut start = [0u8; 5];
        stream.write_all(request.as_bytes()).is_ok()
            && stream.read_exact(&mut start).is_ok()
            && &start == b"HTTP/"
    })
}

/// The PATH of the user's shell. An app opened from Finder or the Dock gets macOS's short PATH,
/// which on most machines has neither `node` nor `claude`. One started from a terminal has the
/// shell's already, so it gets `None`, as it does when the shell does not answer.
fn shell_path() -> Option<String> {
    const MARK: &str = "__BOTDESK_PATH__";
    if !cfg!(target_os = "macos") || std::env::var_os("TERM").is_some() {
        return None;
    }
    let shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/zsh".into());
    let mut child = Command::new(shell)
        .args(["-ilc", &format!("printf '%s' \"{MARK}${{PATH}}{MARK}\"")])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .ok()?;
    let mut stdout = child.stdout.take()?;
    let (sent, got) = std::sync::mpsc::channel();
    thread::spawn(move || {
        let mut printed = String::new();
        let _ = stdout.read_to_string(&mut printed);
        let _ = sent.send(printed);
    });
    let printed = got.recv_timeout(Duration::from_secs(10)).ok();
    let _ = child.kill();
    let _ = child.wait();
    printed?
        .split(MARK)
        .nth(1)
        .filter(|path| !path.is_empty())
        .map(str::to_owned)
}

fn strip_ansi(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut chars = text.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '\x1b' && chars.peek() == Some(&'[') {
            chars.next();
            while let Some(&next) = chars.peek() {
                chars.next();
                if next.is_ascii_alphabetic() {
                    break;
                }
            }
        } else {
            out.push(c);
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::strip_ansi;

    #[test]
    fn strips_terminal_colours_from_the_output() {
        assert_eq!(
            strip_ansi("\x1b[32mready\x1b[0m on \x1b[?25h4472"),
            "ready on 4472"
        );
    }
}
