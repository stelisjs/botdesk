import { readdir, stat } from "node:fs/promises";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { chatProjection, defineHandler } from "stelisjs";
import { folderOf, type BotFile } from "../bots/folders.ts";
import { ListBotFiles } from "../commands/commands.ts";

const inside = (folder: string, path: string) => {
  const rest = relative(folder, path);
  return (
    rest !== ".." && !rest.startsWith(`..${sep}`) && !isAbsolute(rest)
  );
};

async function entryOf(directory: string, name: string) {
  try {
    const stats = await stat(join(directory, name));
    const entry: BotFile = {
      name,
      folder: stats.isDirectory(),
      size: stats.size,
      modified: stats.mtime.toISOString(),
    };
    return [entry];
  } catch {
    // A link to nothing, or a file removed since the directory was read.
    return [];
  }
}

const byKindThenName = (one: BotFile, other: BotFile) =>
  Number(other.folder) - Number(one.folder) ||
  one.name.localeCompare(other.name);

export default defineHandler({
  trigger: ListBotFiles,
  handler: async ({ payload: { bot, path = "" } }, { getState }) => {
    const chats = await getState(chatProjection);
    const folder = folderOf(chats, bot);
    if (folder === undefined) {
      const name = chats.instances[bot]?.name ?? bot;
      throw new Error(`${name} has no folder.`);
    }
    const directory = resolve(folder, path);
    if (!inside(folder, directory)) {
      throw new Error(`${path} is not inside ${folder}.`);
    }
    const names = await readdir(directory).catch(() => {
      throw new Error(`There is no folder ${path} in ${folder}.`);
    });
    const entries = await Promise.all(
      names
        .filter((name) => !name.startsWith("."))
        .map((name) => entryOf(directory, name)),
    );
    return { folder, entries: entries.flat().sort(byKindThenName) };
  },
});
