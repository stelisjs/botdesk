import { defineProcessManager } from "stelisjs";
import { DynamicBotCreated } from "stelisjs/events";
import { MakeBotFolder } from "../commands/commands.ts";

/** Gives each bot made in the chat a folder of its own. */
export const makeBotFolder = defineProcessManager({
  trigger: DynamicBotCreated,
  handler: async ({ payload: { id, name } }, { sendCommand }) => {
    await sendCommand(MakeBotFolder.create({ bot: id, name }));
  },
});
