import { execFileSync } from "node:child_process";

const MARK = "__BOTDESK_PATH__";

/**
 * Gives this process the PATH of the user's shell. An app opened from Finder or the Dock gets
 * macOS's short PATH, which on most machines has neither `node` nor `claude`. One started from a
 * terminal has the shell's already. When the shell does not answer, the PATH stays as it is.
 */
export function useShellPath() {
  if (process.platform !== "darwin" || process.env.TERM) return;
  try {
    const printed = execFileSync(
      process.env.SHELL ?? "/bin/zsh",
      ["-ilc", `printf '%s' "${MARK}\${PATH}${MARK}"`],
      { encoding: "utf8", timeout: 10_000, stdio: ["ignore", "pipe", "ignore"] },
    );
    const path = printed.split(MARK)[1];
    if (path) process.env.PATH = path;
  } catch {}
}
