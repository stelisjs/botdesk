import { command, query } from "stelisjs/events";
import { z } from "zod";
import { BotFile } from "../bots/folders.ts";

export const PostToFeed = command(
  "PostToFeed",
  z
    .object({
      text: z.string().trim().min(1).describe("The post, in Markdown."),
    })
    .describe(
      "Post to the user's feed, as a message in your direct message with the user. Post finished work or a finding the user will want to read later, in a few sentences that stand on their own for a reader who did not follow the conversation. Answer the conversation itself with `sendMessage`.",
    ),
);

export const NameUser = command(
  "NameUser",
  z.object({
    name: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .describe("What the bots call the user."),
  }),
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

export const MakeBotFolder = command(
  "MakeBotFolder",
  z.object({
    bot: z.string().min(1),
    name: z.string().trim().min(1),
  }),
  { result: z.object({ folder: z.string() }) },
);

/** Writes the servers and skills ticked in the bot's form into its folder. */
export const ApplyBotChoices = command(
  "ApplyBotChoices",
  z.object({ bot: z.string().min(1) }),
);

export const ListBotFiles = query(
  "ListBotFiles",
  z.object({
    bot: z.string().min(1),
    /** A directory inside the bot's folder, relative to it. */
    path: z.string().optional(),
  }),
  {
    result: z.object({
      /** The bot's folder. */
      folder: z.string(),
      entries: z.array(BotFile),
    }),
  },
);

const RailApp = z.object({
  app: z.string().min(1).describe("The name of the app's plugin."),
});

/** Takes the app's page off the rail. */
export const HideAppFromRail = command("HideAppFromRail", RailApp);

export const ShowAppInRail = command("ShowAppInRail", RailApp);
