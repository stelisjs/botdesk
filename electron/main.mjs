import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";

const projectDir = dirname(dirname(fileURLToPath(import.meta.url)));
const uiUrl = `http://localhost:${process.env.BOTBOOK_UI_PORT ?? 4472}`;
const uiOrigin = new URL(uiUrl).origin;
const stopTimeoutMs = 10_000;
const slowStartMs = 30_000;
const outputLimit = 50_000;

let window;
let server;
let serverRunning = false;
let quitting = false;
let output = "";
let serverEnded;
const serverEnd = new Promise((resolve) => {
  serverEnded = resolve;
});

if (app.requestSingleInstanceLock()) {
  run();
} else {
  app.quit();
}

function run() {
  server = startServer();
  app.on("second-instance", () => {
    if (window) {
      if (window.isMinimized()) window.restore();
      app.focus({ steal: true });
      window.focus();
    }
  });
  app.on("window-all-closed", () => app.quit());
  app.on("web-contents-created", (_, contents) => keepOtherSitesOutside(contents));
  ipcMain.handle("botbook:pick-folder", pickFolder);
  ipcMain.handle("botbook:show-in-folder", showInFolder);
  app.on("before-quit", (event) => {
    if (!serverRunning) return;
    event.preventDefault();
    if (quitting) return;
    quitting = true;
    stopServer().then(() => app.quit());
  });
  app.whenReady().then(() => {
    // Registered once ready, so Node's handler replaces Chromium's, which dies on a second signal.
    for (const signal of ["SIGINT", "SIGTERM"]) {
      process.on(signal, () => app.quit());
    }
  });
  process.on("exit", () => {
    if (serverRunning) killServerGroup("SIGKILL");
  });
  waitForUi().then(async (answered) => {
    if (answered) {
      await app.whenReady();
      show(uiUrl);
    }
  });
}

function startServer() {
  const stelisPackage = join(projectDir, "node_modules", "stelisjs");
  const { bin } = JSON.parse(readFileSync(join(stelisPackage, "package.json"), "utf8"));
  const child = spawn("node", [join(stelisPackage, bin.stelis), "start"], {
    cwd: projectDir,
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  serverRunning = true;
  child.stdout.on("data", (chunk) => record(chunk, process.stdout));
  child.stderr.on("data", (chunk) => record(chunk, process.stderr));
  child.on("error", (err) => {
    if (child.pid !== undefined) return;
    output += `Botbook runs the server with the node on the PATH: ${err.message}\n`;
    onServerEnd();
  });
  child.on("exit", (code, signal) => {
    output += `\nThe server exited with ${signal ?? `code ${code}`}.\n`;
    onServerEnd();
  });
  return child;
}

function record(chunk, stream) {
  stream.write(chunk);
  output = (output + chunk.toString()).slice(-outputLimit);
}

function onServerEnd() {
  if (!serverRunning) return;
  serverRunning = false;
  serverEnded();
  if (!quitting) {
    app.whenReady().then(() => show(outputPage("The Botbook server stopped")));
  }
}

async function stopServer() {
  const timer = setTimeout(() => killServerGroup("SIGKILL"), stopTimeoutMs);
  server.kill("SIGTERM");
  await serverEnd;
  clearTimeout(timer);
}

function killServerGroup(signal) {
  try {
    process.kill(-server.pid, signal);
  } catch {}
}

async function waitForUi() {
  const slow = setTimeout(async () => {
    await app.whenReady();
    if (serverRunning && !window) show(outputPage(`Botbook does not answer on ${uiUrl} yet`));
  }, slowStartMs);
  while (serverRunning) {
    try {
      await fetch(uiUrl, { signal: AbortSignal.timeout(2_000) });
      break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  clearTimeout(slow);
  return serverRunning;
}

function show(url) {
  if (!window) {
    window = createWindow();
  }
  window.loadURL(url);
}

function createWindow() {
  const created = new BrowserWindow({
    title: "Botbook",
    width: 1280,
    height: 860,
    webPreferences: { preload: join(projectDir, "electron", "preload.cjs") },
  });
  created.on("page-title-updated", (event) => event.preventDefault());
  created.on("closed", () => {
    window = undefined;
  });
  const contents = created.webContents;
  let shown;
  contents.on("did-finish-load", () => {
    const url = contents.getURL();
    const page = url.startsWith("data:") ? "the server's output" : url;
    if (page !== shown) console.log(`Botbook shows ${page}`);
    shown = page;
  });
  return created;
}

function fromUi(event) {
  return event.sender === window?.webContents && isUi(event.senderFrame?.url);
}

async function pickFolder(event, defaultPath) {
  if (!fromUi(event)) throw new Error("Only Botbook's window picks folders.");
  const { canceled, filePaths } = await dialog.showOpenDialog(window, {
    properties: ["openDirectory", "createDirectory"],
    ...(typeof defaultPath === "string" ? { defaultPath } : {}),
  });
  return canceled ? undefined : filePaths[0];
}

// Selects the file in Finder and never opens it: a bot may have written a file that runs.
function showInFolder(event, path) {
  if (!fromUi(event)) throw new Error("Only Botbook's window shows files.");
  if (typeof path !== "string" || !isAbsolute(path)) {
    throw new Error("Botbook shows a file by its full path.");
  }
  shell.showItemInFolder(path);
}

function keepOtherSitesOutside(contents) {
  contents.setWindowOpenHandler(({ url }) => {
    if (isUi(url)) return { action: "allow" };
    openOutside(url);
    return { action: "deny" };
  });
  contents.on("will-navigate", (event) => {
    if (isUi(event.url)) return;
    event.preventDefault();
    openOutside(event.url);
  });
}

function isUi(url) {
  return URL.parse(url)?.origin === uiOrigin;
}

function openOutside(url) {
  if (["http:", "https:", "mailto:"].includes(URL.parse(url)?.protocol)) {
    shell.openExternal(url);
  }
}

function outputPage(heading) {
  const text = output.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "").trim() || "The server printed nothing.";
  const html = `<!doctype html><meta charset="utf-8"><title>Botbook</title><body style="margin:0;padding:24px;font:13px ui-monospace,Menlo,monospace;background:#fff;color:#111"><h1 style="font:600 16px system-ui,sans-serif">${escapeHtml(heading)}</h1><pre style="white-space:pre-wrap">${escapeHtml(text)}</pre></body>`;
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}
