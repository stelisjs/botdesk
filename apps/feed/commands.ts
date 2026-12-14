import { command } from "stelisjs/events";
import { z } from "zod";
import { MAX_SLIDES, Slide } from "./gallery.ts";

export const Post = command(
  "feed.Post",
  z
    .object({
      text: z.string().trim().min(1).describe("The post, in Markdown."),
      gallery: z
        .array(Slide)
        .min(1)
        .max(MAX_SLIDES)
        .optional()
        .describe(
          `Pictures the feed shows under the text, one at a time, with buttons to the previous and the next one. Up to ${MAX_SLIDES}, in the order to show them. Use it when what you post has a picture for each item, such as the featured picture of each article you read; the text then introduces them.`,
        ),
    })
    .describe(
      "Post to the user's feed, as a message in your direct message with the user. Post finished work or a finding the user will want to read later, in a few sentences that stand on their own for a reader who did not follow the conversation. Answer the conversation itself with `sendMessage`. The user comments under the post, in a channel of its own, which you join when a comment mentions you.",
    ),
);

export const tools = [Post];
