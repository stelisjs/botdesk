import { eventUnion, uiEvent } from "stelisjs/events";
import { createStore } from "stelisjs/react";
import { z } from "zod";
import * as commands from "./commands.ts";
import * as handlers from "./handlers.ts";

export const ChatRefused = uiEvent(
  "ChatRefused",
  z.object({ reason: z.string() }),
);

/** What the Messages page asks of the chat. It holds only why the chat last refused. */
export const store = createStore({
  commands,
  handlers: Object.values(handlers),
  events: eventUnion(ChatRefused),
  initial: {} as { refused?: string },
  reduce: (_, event) => ({ refused: event.payload.reason }),
  failed: ChatRefused,
});

export const { StoreProvider, useCommands } = store;
