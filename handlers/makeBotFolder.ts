import { chatProjection, defineHandler } from "stelisjs";
import { OpenChannel, SetChannelDirectory } from "stelisjs/events";
import { choicesOf, folderOf } from "../bots/folders.ts";
import { applyChoices, readLibrary } from "../bots/library.ts";
import { makeFolder } from "../bots/makeFolder.ts";
import { MakeBotFolder } from "../commands/commands.ts";
import { setup } from "../projections/setup.ts";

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
    const library = await readLibrary(done.folder);
    const folder = await makeFolder(done.folder, name);
    await applyChoices(folder, library, choicesOf(chats, bot));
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
