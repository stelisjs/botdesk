import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const NAME = "Botdesk";
/** Goes up when what `makeApp` puts in the app changes, so an app made before is made again. */
const RECIPE = 2;
const require = createRequire(import.meta.url);

/** Runs a command and keeps its output out of the terminal unless it fails. */
const run = (command, args) => execFileSync(command, args, { stdio: "pipe" });

/**
 * Makes Botdesk.app in `outDir` and returns where it is and the program inside it. macOS only.
 *
 * It is a copy of Electron's app with Botdesk's name and icon, since the Dock reads both from the
 * app itself, and nothing the running app says changes them. Opened, it runs `electron/main.mjs`
 * of `projectDir`, so it follows the code there and only works on this machine. An app that is up
 * to date with Electron, the icon and the folder is left as it is.
 */
export function makeApp({ projectDir, outDir }) {
  const binary = require("electron");
  const original = resolve(binary, "../../..");
  const icon = join(projectDir, "electron", "icon.png");
  const made = join(outDir, `${NAME}.app`);
  const stampFile = join(outDir, `${NAME}.app.json`);
  const stamp = JSON.stringify({
    recipe: RECIPE,
    electron: require("electron/package.json").version,
    icon: statSync(icon).mtimeMs,
    projectDir,
  });
  const upToDate =
    existsSync(made) && existsSync(stampFile) && readFileSync(stampFile, "utf8") === stamp;
  if (!upToDate) {
    rmSync(made, { recursive: true, force: true });
    mkdirSync(outDir, { recursive: true });
    // -c clones the files where the disk can, so the copy takes almost no room.
    run("cp", ["-Rc", original, made]);
    const plist = join(made, "Contents", "Info.plist");
    for (const key of ["CFBundleName", "CFBundleDisplayName"]) {
      run("plutil", ["-replace", key, "-string", NAME, plist]);
    }
    const resources = join(made, "Contents", "Resources");
    writeIcns(icon, join(resources, "electron.icns"));
    // Electron runs the folder `app` in its resources when there is one.
    mkdirSync(join(resources, "app"));
    writeFileSync(
      join(resources, "app", "package.json"),
      JSON.stringify({ name: NAME.toLowerCase(), productName: NAME, main: "main.mjs" }),
    );
    writeFileSync(
      join(resources, "app", "main.mjs"),
      `import ${JSON.stringify(pathToFileURL(join(projectDir, "electron", "main.mjs")).href)};\n`,
    );
    writeFileSync(stampFile, stamp);
  }
  return { app: made, binary: join(made, relative(original, binary)) };
}

/** Writes the icon in the sizes macOS asks an app for. */
function writeIcns(icon, file) {
  const iconset = join(mkdtempSync(join(tmpdir(), "botdesk-icon-")), "icon.iconset");
  mkdirSync(iconset);
  for (const size of [16, 32, 128, 256, 512]) {
    for (const scale of [1, 2]) {
      const pixels = String(size * scale);
      const name = `icon_${size}x${size}${scale === 2 ? "@2x" : ""}.png`;
      run("sips", ["-z", pixels, pixels, icon, "--out", join(iconset, name)]);
    }
  }
  run("iconutil", ["-c", "icns", iconset, "-o", file]);
  rmSync(dirname(iconset), { recursive: true, force: true });
}

// `pnpm app`
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.platform !== "darwin") {
    console.error("pnpm app makes a macOS app. On this system, use pnpm start.");
    process.exit(1);
  }
  const projectDir = dirname(dirname(fileURLToPath(import.meta.url)));
  const { app } = makeApp({ projectDir, outDir: join(projectDir, "out") });
  console.log(`${app}\nOpen it, or drag it to the Dock or to Applications. It runs the code in ${projectDir}.`);
}
