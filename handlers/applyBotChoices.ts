import { chatProjection, defineHandler } from "stelisjs";
import { choicesOf, folderOf } from "../bots/folders.ts";
import { applyChoices, readLibrary } from "../bots/library.ts";
import { ApplyBotChoices } from "../commands/commands.ts";
import { setup } from "../projections/setup.ts";

/** A bot without a folder gets its choices when `MakeBotFolder` makes one. */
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
