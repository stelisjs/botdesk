import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const stelis = resolve(
  process.env.STELIS_REPO ?? join(homedir(), "git", "orchideventsourcing"),
);
const vendor = join(root, "vendor");

const run = (cwd, command, args) =>
  execFileSync(command, args, { cwd, stdio: "inherit" });

const { version } = JSON.parse(
  readFileSync(join(stelis, "package.json"), "utf8"),
);
const commit = execFileSync("git", ["rev-parse", "--short=8", "HEAD"], {
  cwd: stelis,
  encoding: "utf8",
}).trim();
const tarball = `stelisjs-${version}-${commit}.tgz`;

mkdirSync(vendor, { recursive: true });
run(stelis, "pnpm", ["pack", "--out", join(vendor, tarball)]);

for (const file of readdirSync(vendor)) {
  if (file.startsWith("stelisjs-") && file !== tarball) {
    rmSync(join(vendor, file));
  }
}

run(root, "pnpm", ["add", `file:vendor/${tarball}`]);
