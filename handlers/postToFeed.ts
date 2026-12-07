import { defineHandler } from "stelisjs";
import { PostBotMessage } from "stelisjs/events";
import { PostToFeed } from "../commands/commands.ts";
import { Posted } from "../events/events.ts";

export default defineHandler({
  trigger: PostToFeed,
  handler: async ({ payload: { text } }, { bot, sendCommand, emit }) => {
    if (bot === undefined) {
      throw new Error("Only a bot posts to the feed.");
    }
    const { status, result, reason } = await sendCommand(
      PostBotMessage.create({ bot, content: text }),
    );
    if (status !== "done" || result === undefined) {
      throw new Error(reason ?? "The post was not sent.");
    }
    const { channelId, messageId } = result;
    await emit(Posted.create({ bot, text, channelId, messageId }));
  },
});
