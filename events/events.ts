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
