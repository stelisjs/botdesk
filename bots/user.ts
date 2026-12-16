import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const START = "<!-- botdesk:user -->";
const END = "<!-- /botdesk:user -->";

const read = (path: string) =>
  readFile(path, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") {
      return "";
    }
    throw error;
  });

/**
 * Writes the user's name in the `CLAUDE.md` of Botdesk's folder, which Claude
 * Code reads in every bot's folder under it. The name goes between two
 * comments, so a later name replaces it and the rest of the file stays.
 */
export async function writeUserNote(folder: string, name: string) {
  const path = join(folder, "CLAUDE.md");
  const text = await read(path);
  const note = `${START}\nThe user's name is ${name}. Use it the way a colleague would: in a first greeting or now and then, not at the start of every message.\n${END}`;
  const start = text.indexOf(START);
  const end = text.lastIndexOf(END);
  if (start >= 0 && end > start) {
    await writeFile(
      path,
      text.slice(0, start) + note + text.slice(end + END.length),
    );
    return;
  }
  const before = text.trimEnd();
  await writeFile(path, `${before === "" ? "" : `${before}\n\n`}${note}\n`);
}
