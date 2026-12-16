import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeApp } from "./app.mjs";

const projectDir = dirname(dirname(fileURLToPath(import.meta.url)));

/** On macOS the window comes from Botdesk.app, so the Dock shows Botdesk's name and icon. */
const [binary, args] =
  process.platform === "darwin"
    ? [makeApp({ projectDir, outDir: join(projectDir, "out") }).binary, []]
    : [createRequire(import.meta.url)("electron"), [join(projectDir, "electron", "main.mjs")]];

const child = spawn(binary, args, { stdio: "inherit" });
let closed = false;
child.on("close", (code, signal) => {
  closed = true;
  if (code === null) {
    console.error(`Botdesk exited with signal ${signal}`);
    process.exit(1);
  }
  process.exit(code);
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (!closed) child.kill(signal);
  });
}
