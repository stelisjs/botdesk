import { command } from "stelisjs/events";
import { z } from "zod";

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

/** Writes the servers and skills ticked in the bot's form into its folder. */
export const ApplyBotChoices = command(
  "ApplyBotChoices",
  z.object({ bot: z.string().min(1) }),
);

const RailApp = z.object({
  app: z.string().min(1).describe("The name of the app's plugin."),
});

/** Takes the app's page off the rail. */
export const HideAppFromRail = command("HideAppFromRail", RailApp);

export const ShowAppInRail = command("ShowAppInRail", RailApp);
