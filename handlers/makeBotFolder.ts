import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chatProjection, defineHandler } from "stelisjs";
import { OpenChannel, SetChannelDirectory } from "stelisjs/events";
import { folderName, folderOf } from "../bots/folders.ts";
import { MakeBotFolder } from "../commands/commands.ts";
import { setup } from "../projections/setup.ts";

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

/** Makes `<setup>/<name>`, or `<name>-2`, `<name>-3` and so on when it is taken. */
async function makeFolder(parent: string, name: string): Promise<string> {
  const base = join(parent, folderName(name));
  for (let attempt = 1; ; attempt++) {
    const path = attempt === 1 ? base : `${base}-${attempt}`;
    if (await made(path)) {
      return path;
    }
  }
}

export default defineHandler({
  trigger: MakeBotFolder,
  handler: async ({ payload: { bot, name } }, { getState, sendCommand }) => {
    const done = await getState(setup);
    if (done.status !== "done") {
      throw new Error("Botbook is not set up yet. Choose its folder first.");
    }
    const chats = await getState(chatProjection);
    const existing = folderOf(chats, bot);
    if (existing !== undefined) {
      throw new Error(`${name} already works in ${existing}.`);
    }
    const folder = await makeFolder(done.folder, name);
    let channelId = chats.direct[bot];
    if (channelId === undefined) {
      const opened = await sendCommand(OpenChannel.create({ bot }));
      if (opened.status !== "done" || opened.result === undefined) {
        throw new Error(opened.reason ?? `${name}'s direct message did not open.`);
      }
      channelId = opened.result.channelId;
    }
    const set = await sendCommand(
      SetChannelDirectory.create({ channelId, cwd: folder }),
    );
    if (set.status !== "done") {
      throw new Error(set.reason ?? `${name}'s folder was not set.`);
    }
    return { folder };
  },
});
