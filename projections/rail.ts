import { eventUnion, projection } from "stelisjs/events";
import type { z } from "zod";
import { AppHiddenFromRail, AppShownInRail } from "../events/events.ts";

export const RailEvent = eventUnion(AppHiddenFromRail, AppShownInRail);
export type RailEvent = z.infer<typeof RailEvent>;

export interface Rail {
  /** The plugins of the apps the user took off the rail. Every other app is on it. */
  hidden: string[];
}

export const fullRail = (): Rail => ({ hidden: [] });

export function reduceRail(rail: Rail, event: RailEvent): Rail {
  const others = rail.hidden.filter((app) => app !== event.payload.app);
  return {
    hidden:
      event.type === AppHiddenFromRail.name
        ? [...others, event.payload.app]
        : others,
  };
}

export const rail = projection(RailEvent, {
  initial: fullRail,
  reduce: reduceRail,
});
