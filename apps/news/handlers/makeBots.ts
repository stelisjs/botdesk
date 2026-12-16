import { defineHandler } from "stelisjs";
import { CreateBot } from "stelisjs/events";
import { addServer } from "../../../bots/library.ts";
import { setup } from "../../../projections/setup.ts";
import { BOTS, BROWSER, BROWSER_SERVER, Role } from "../bots.ts";
import { MakeBots } from "../commands.ts";
import { BotMade, STREAM } from "../events.ts";
import { newsPage } from "../projection.ts";

/**
 * Makes the app's two bots, each with the News app and the servers its work needs. A bot the app
 * made once is not made again, so one the user renamed or gave another profile stays theirs.
 * Before Botdesk is set up there is no folder for a bot to work in, and it makes none.
 */
export default defineHandler({
  trigger: MakeBots,
  handler: async (_, { emit, getState, sendCommand }) => {
    const done = await getState(setup);
    if (done.status !== "done") {
      return;
    }
    const { bots } = await getState(newsPage);
    for (const role of Role.options) {
      if (bots[role] !== undefined) {
        continue;
      }
      const { name, prompt, servers } = BOTS[role];
      if (servers.includes(BROWSER)) {
        // The bot's folder gets the servers its form ticks from the library, so the library needs it.
        await addServer(done.folder, BROWSER, BROWSER_SERVER);
      }
      const { result } = await sendCommand(
        CreateBot.create({
          name,
          template: "claude",
          config: { servers },
          prompt,
          plugins: ["news"],
        }),
      );
      // Stelis answers with the bot it made, which the command's type does not say.
      const made = (result as { id?: unknown } | undefined)?.id;
      if (typeof made !== "string") {
        throw new Error(`Stelis did not say which bot it made as ${name}.`);
      }
      await emit(BotMade.create({ role, bot: made }), { streamId: STREAM });
    }
  },
});
