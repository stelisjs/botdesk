import { defineHandler } from "stelisjs";
import { PostBotMessage } from "stelisjs/events";
import { PostToFeed } from "../commands/commands.ts";
import type { Slide } from "../commands/gallery.ts";
import { Posted } from "../events/events.ts";

/**
 * The gallery as a list under the text, so the direct message, where the user's comments go,
 * says what the pictures were.
 */
const asList = (gallery: readonly Slide[]) =>
  gallery
    .map(({ title, description, link }) => {
      const name = link === undefined ? `**${title}**` : `**[${title}](${link})**`;
      return description === undefined ? `- ${name}` : `- ${name}: ${description}`;
    })
    .join("\n");

export default defineHandler({
  trigger: PostToFeed,
  handler: async ({ payload: { text, gallery } }, { bot, sendCommand, emit }) => {
    if (bot === undefined) {
      throw new Error("Only a bot posts to the feed.");
    }
    const content =
      gallery === undefined ? text : `${text}\n\n${asList(gallery)}`;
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
