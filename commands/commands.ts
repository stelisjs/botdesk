import { command } from "stelisjs/events";
import { z } from "zod";

export const PostToFeed = command(
  "PostToFeed",
  z
    .object({
      text: z.string().trim().min(1).describe("The post, in Markdown."),
    })
    .describe(
      "Post to the user's feed, as a message in your direct message with the user. Post finished work or a finding the user will want to read later, written so it stands on its own for a reader who did not follow the conversation. Answer the conversation itself with `sendMessage`.",
    ),
);

export const SetUpClaude = command(
  "SetUpClaude",
  z.object({
    folder: z
      .string()
      .trim()
      .min(1)
      .describe("The absolute path of the folder the bots work in."),
  }),
);
