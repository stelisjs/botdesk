import { eventUnion, projection } from "stelisjs/events";
import type { z } from "zod";
import {
  AppDisabled,
  AppEnabled,
  AppHiddenFromRail,
  AppShownInRail,
} from "../events/events.ts";

export const RailEvent = eventUnion(
  AppEnabled,
  AppDisabled,
  AppHiddenFromRail,
  AppShownInRail,
);
export type RailEvent = z.infer<typeof RailEvent>;

export interface Rail {
  /** The plugins of the apps the user turned on. Every other app is off. */
  enabled: string[];
  /** The plugins of the apps the user took off the rail. An app that is on and not here is on it. */
  hidden: string[];
}

export const emptyRail = (): Rail => ({ enabled: [], hidden: [] });

const without = (apps: string[], app: string) =>
  apps.filter((each) => each !== app);

export function reduceRail(rail: Rail, event: RailEvent): Rail {
  const { app } = event.payload;
  switch (event.type) {
    case AppEnabled.name:
      return { ...rail, enabled: [...without(rail.enabled, app), app] };
    case AppDisabled.name:
      return { ...rail, enabled: without(rail.enabled, app) };
    case AppHiddenFromRail.name:
      return { ...rail, hidden: [...without(rail.hidden, app), app] };
    case AppShownInRail.name:
      return { ...rail, hidden: without(rail.hidden, app) };
  }
}

/** The apps the rail shows, of `apps`: the ones that are on and not taken off it. */
export const onRail = <App extends { plugin: string }>(
  { enabled, hidden }: Rail,
  apps: App[],
) =>
  apps.filter(
    ({ plugin }) => enabled.includes(plugin) && !hidden.includes(plugin),
  );

export const rail = projection(RailEvent, {
  initial: emptyRail,
  reduce: reduceRail,
});
