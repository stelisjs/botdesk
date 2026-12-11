import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { folderName } from "./folders.ts";

const made = (path: string) =>
  mkdir(path).then(
    () => true,
    (error: NodeJS.ErrnoException) => {
      if (error.code === "EEXIST") {
        return false;
      }
      throw error;
    },
  );

/** Makes `<parent>/<name>`, or `<name>-2`, `<name>-3` and so on when it is taken. */
export async function makeFolder(parent: string, name: string): Promise<string> {
  const base = join(parent, folderName(name));
  for (let attempt = 1; ; attempt++) {
    const path = attempt === 1 ? base : `${base}-${attempt}`;
    if (await made(path)) {
      return path;
    }
  }
}
