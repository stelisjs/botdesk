import { event } from "stelisjs/events";
import { z } from "zod";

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
