import { chatProjection, defineHandler } from "stelisjs";
import { UpdateBot } from "stelisjs/events";
import { choicesOf } from "../bots/folders.ts";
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
    const instance = chats.instances[bot];
    if (instance === undefined) {
      throw new Error(`There is no bot "${name}".`);
    }
    if (instance.folder !== undefined) {
      throw new Error(`${name} already works in ${instance.folder}.`);
    }
    const library = await readLibrary(done.folder);
    const folder = await makeFolder(done.folder, name);
    await applyChoices(folder, library, choicesOf(chats, bot));
    const { triggers: _, ...settings } = instance;
    const updated = await sendCommand(UpdateBot.create({ ...settings, folder }));
    if (updated.status !== "done") {
      throw new Error(updated.reason ?? `${name}'s folder was not set.`);
    }
    return { folder };
  },
});
