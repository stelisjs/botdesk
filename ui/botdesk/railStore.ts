import { eventUnion, uiEvent } from "stelisjs/events";
import { createStore } from "stelisjs/react";
import { z } from "zod";
import {
  DisableApp,
  EnableApp,
  HideAppFromRail,
  ShowAppInRail,
} from "../../commands/commands.ts";
import {
  emptyRail,
  RailEvent,
  reduceRail,
  type Rail,
} from "../../projections/rail.ts";

export const RailRefused = uiEvent(
  "RailRefused",
  z.object({ reason: z.string() }),
);

/** The apps that are on and the ones off the rail; without either until the page has the `rail` snapshot. */
export type RailPage = Partial<Rail> & { refused?: string };

export const railStore = createStore({
  commands: { DisableApp, EnableApp, HideAppFromRail, ShowAppInRail },
  handlers: [],
  events: eventUnion(RailEvent, RailRefused),
  initial: {} as RailPage,
  reduce: (page, event, envelope): RailPage => {
    if (event.type === RailRefused.name) {
      return { ...page, refused: event.payload.reason };
    }
    if (envelope === undefined) {
      return page;
    }
    return reduceRail({ ...emptyRail(), ...page }, event);
  },
  snapshot: "rail",
  failed: RailRefused,
});

export const {
  StoreProvider: RailProvider,
  useStore: useRail,
  useCommands: useRailCommands,
} = railStore;
