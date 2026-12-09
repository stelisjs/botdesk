import { useSyncExternalStore } from "react";
import {
  uiHandlers,
  type CommandOutcome,
  type PendingCommand,
  type UiHandlerDef,
} from "stelisjs/events";

type Creatable = { create(payload: never): PendingCommand };

/**
 * A store as `createStore` makes it, without a server: its commands run their
 * real UI handlers, whose `sendCommand` and `query` are the test's, and the
 * events they emit go through the real reducer.
 */
export function fakeStore<State, Event>({
  commands,
  handlers,
  reduce,
  initial,
  sendCommand,
  query,
}: {
  commands: Record<string, Creatable>;
  handlers: readonly UiHandlerDef[];
  reduce: (state: State, event: Event) => State;
  initial: () => State;
  sendCommand: (command: PendingCommand) => Promise<Partial<CommandOutcome>>;
  query: (query: PendingCommand) => Promise<unknown>;
}) {
  let state = initial();
  const listeners = new Set<() => void>();
  const dispatcher = uiHandlers(handlers);
  const context = {
    sendCommand,
    query,
    emit: async (event: unknown) => {
      state = reduce(state, event as Event);
      for (const listener of listeners) {
        listener();
      }
    },
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return {
    reset() {
      state = initial();
    },
    useStore: <Selected,>(select: (state: State) => Selected) =>
      useSyncExternalStore(subscribe, () => select(state)),
    useCommands: () =>
      new Proxy(
        {},
        {
          get:
            (_, name: string) =>
            (payload = {}) =>
              void dispatcher.dispatch(
                commands[name]!.create(payload as never),
                context as never,
              ),
        },
      ),
  };
}
