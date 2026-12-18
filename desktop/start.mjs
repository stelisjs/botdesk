import { spawn, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const desktopDir = dirname(fileURLToPath(import.meta.url));
const projectDir = dirname(desktopDir);
const RUNE_CLI =
  "git clone https://github.com/anomalyco/rune && cd rune && git checkout 1a39fbcf4538616f6f8981245b47b65c7a91c5bd && cargo install --locked --path crates/rune-cli";

/** Runs a build step in the terminal and stops here when it fails. */
function step(command, args, missing) {
  const { error, status } = spawnSync(command, args, { cwd: desktopDir, stdio: "inherit" });
  if (error?.code === "ENOENT") {
    console.error(missing);
    process.exit(1);
  }
  if (error || status !== 0) process.exit(status ?? 1);
}

/**
 * Builds Botdesk's window and returns the program to run.
 *
 * On macOS that is out/Botdesk.app, made by `rune bundle`, since the Dock reads the name and icon
 * from the app itself. The app runs the code in this folder, so it only works on this machine.
 */
function build() {
  if (process.platform === "darwin") {
    step("rune", ["bundle"], `Botdesk's window is built with the Rune CLI. Install it with:\n  ${RUNE_CLI}`);
    return join(projectDir, "out", "Botdesk.app", "Contents", "MacOS", "botdesk");
  }
  step("cargo", ["build", "--release"], "Botdesk's window is built with Rust. Install it from https://rustup.rs");
  const exe = process.platform === "win32" ? "botdesk.exe" : "botdesk";
  return join(desktopDir, "target", "release", exe);
}

const binary = build();

// `pnpm app`
if (process.argv.includes("--make")) {
  if (process.platform === "darwin") {
    console.log(
      `${dirname(dirname(dirname(binary)))}\nOpen it, or drag it to the Dock or to Applications. It runs the code in ${projectDir}.`,
    );
  } else {
    console.log(binary);
  }
  process.exit(0);
}

// `pnpm start`
const child = spawn(binary, [], { cwd: projectDir, stdio: "inherit" });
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
