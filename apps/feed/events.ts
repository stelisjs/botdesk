import { event } from "stelisjs/events";
import { z } from "zod";

const Slide = z.object({
  picture: z.string(),
  title: z.string(),
  description: z.string().optional(),
  link: z.string().optional(),
});

export const Posted = event(
  "feed.Posted",
  z.object({
    bot: z.string(),
    text: z.string(),
    /** Pictures the feed shows under the text, one at a time. */
    gallery: z.array(Slide).optional(),
    channelId: z.string(),
    messageId: z.string(),
  }),
);
