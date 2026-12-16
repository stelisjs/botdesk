import { event } from "stelisjs/events";
import { z } from "zod";

export const ClaudeSetUp = event(
  "ClaudeSetUp",
  z.object({ folder: z.string() }),
);

export const UserNamed = event("UserNamed", z.object({ name: z.string() }));

/** The user turned the app on. Every app is off until then. */
export const AppEnabled = event("AppEnabled", z.object({ app: z.string() }));

export const AppDisabled = event("AppDisabled", z.object({ app: z.string() }));

/** The user took the page of an app that is on off the rail. Apps still links to it. */
export const AppHiddenFromRail = event(
  "AppHiddenFromRail",
  z.object({ app: z.string() }),
);

export const AppShownInRail = event(
  "AppShownInRail",
  z.object({ app: z.string() }),
);
