import { defineProcessManager } from "stelisjs";
import { DynamicBotUpdated } from "stelisjs/events";
import { ApplyBotChoices } from "../commands/commands.ts";

/** The edit form saves on every change, so a burst of edits writes the folder once. */
export const applyBotChoices = defineProcessManager({
  trigger: DynamicBotUpdated,
  concurrency: { key: ({ payload }) => payload.id },
  debounce: 500,
  handler: async ({ payload: { id } }, { sendCommand }) => {
    await sendCommand(ApplyBotChoices.create({ bot: id }));
  },
});
