import { event } from "stelisjs/events";
import { z } from "zod";

export const Posted = event(
  "Posted",
  z.object({
    bot: z.string(),
    text: z.string(),
    channelId: z.string(),
    messageId: z.string(),
  }),
);

export const ClaudeSetUp = event(
  "ClaudeSetUp",
  z.object({ folder: z.string() }),
);

export const UserNamed = event("UserNamed", z.object({ name: z.string() }));
