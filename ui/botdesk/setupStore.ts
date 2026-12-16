import { eventUnion, uiEvent } from "stelisjs/events";
import { createStore } from "stelisjs/react";
import { z } from "zod";
import { NameUser, SetUpClaude } from "../../commands/commands.ts";
import {
  reduceSetup,
  SetupEvent,
  type Setup,
} from "../../projections/setup.ts";

export const SetupRefused = uiEvent(
  "SetupRefused",
  z.object({ reason: z.string() }),
);

export type SetupPage = (Setup | { status: "loading"; name?: never }) & {
  refused?: string;
};

export const setupStore = createStore({
  commands: { NameUser, SetUpClaude },
  handlers: [],
  events: eventUnion(SetupEvent, SetupRefused),
  initial: { status: "loading" } as SetupPage,
  reduce: (page, event, envelope): SetupPage => {
    if (event.type === SetupRefused.name) {
      return { ...page, refused: event.payload.reason };
    }
    if (envelope === undefined) {
      return page;
    }
    return reduceSetup(
      page.status === "loading" ? { status: "new" } : page,
      event,
    );
  },
  snapshot: "setup",
  failed: SetupRefused,
});

export const {
  StoreProvider: SetupProvider,
  useStore: useSetup,
  useCommands: useSetupCommands,
} = setupStore;
