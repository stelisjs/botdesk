import { defineHandler } from "stelisjs";
import { PostBotMessage } from "stelisjs/events";
import { Post } from "../commands.ts";
import { Posted } from "../events.ts";
import { galleryAsList } from "../gallery.ts";

export default defineHandler({
  trigger: Post,
  handler: async ({ payload: { text, gallery } }, { bot, sendCommand, emit }) => {
    if (bot === undefined) {
      throw new Error("Only a bot posts to the feed.");
    }
    // The direct message lists the pictures, so it says what they were.
    const content =
      gallery === undefined ? text : `${text}\n\n${galleryAsList(gallery)}`;
    const { status, result, reason } = await sendCommand(
      PostBotMessage.create({ bot, content }),
    );
    if (status !== "done" || result === undefined) {
      throw new Error(reason ?? "The post was not sent.");
    }
    const { channelId, messageId } = result;
    await emit(
      Posted.create({
        bot,
        text,
        ...(gallery !== undefined && { gallery }),
        channelId,
        messageId,
      }),
    );
  },
});
