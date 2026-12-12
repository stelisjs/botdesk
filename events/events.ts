import { event } from "stelisjs/events";
import { z } from "zod";

const Slide = z.object({
  picture: z.string(),
  title: z.string(),
  description: z.string().optional(),
  link: z.string().optional(),
});

export const Posted = event(
  "Posted",
  z.object({
    bot: z.string(),
    text: z.string(),
    /** Pictures the feed shows under the text, one at a time. */
    gallery: z.array(Slide).optional(),
    channelId: z.string(),
    messageId: z.string(),
  }),
);

export const ClaudeSetUp = event(
  "ClaudeSetUp",
  z.object({ folder: z.string() }),
);

export const UserNamed = event("UserNamed", z.object({ name: z.string() }));

/** The user took the app's page off the rail. Apps still links to it. */
export const AppHiddenFromRail = event(
  "AppHiddenFromRail",
  z.object({ app: z.string() }),
);

export const AppShownInRail = event(
  "AppShownInRail",
  z.object({ app: z.string() }),
);
