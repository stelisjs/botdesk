import { chatProjection, defineHandler } from "stelisjs";
import { choicesOf, folderOf } from "../bots/folders.ts";
import { applyChoices, readLibrary } from "../bots/library.ts";
import { ApplyBotChoices } from "../commands/commands.ts";
import { setup } from "../projections/setup.ts";

/** Writes what the bot's form ticked into its folder. A bot without a folder is left alone. */
export default defineHandler({
  trigger: ApplyBotChoices,
  handler: async ({ payload: { bot } }, { getState }) => {
    const done = await getState(setup);
    const chats = await getState(chatProjection);
    const folder = folderOf(chats, bot);
    if (done.status !== "done" || folder === undefined) {
      return;
    }
    await applyChoices(
      folder,
      await readLibrary(done.folder),
      choicesOf(chats, bot),
    );
  },
});
