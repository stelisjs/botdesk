import {
  defineUiHandler,
  eventUnion,
  ListPlugins,
  uiCommand,
  uiEvent,
} from "stelisjs/events";
import { createStore } from "stelisjs/react";
import { z } from "zod";

/** A plugin with tools, which a bot turns on as an app. */
export const Plugin = z.object({
  name: z.string(),
  description: z.string().optional(),
  tools: z.array(z.string()),
});
export type Plugin = z.infer<typeof Plugin>;

export const ListApps = uiCommand("ListApps", z.object({}));

export const AppsListed = uiEvent(
  "AppsListed",
  z.object({ plugins: z.array(Plugin) }),
);

export const AppsRefused = uiEvent(
  "AppsRefused",
  z.object({ reason: z.string() }),
);

const reasonOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

export const listApps = defineUiHandler({
  trigger: ListApps,
  handler: async (_, { query, emit }) => {
    try {
      const listed = z
        .object({ plugins: z.array(Plugin) })
        .parse(await query(ListPlugins.create({})));
      await emit(
        AppsListed.create({
          plugins: listed.plugins.filter(({ tools }) => tools.length > 0),
        }),
      );
    } catch (error) {
      await emit(AppsRefused.create({ reason: reasonOf(error) }));
    }
  },
});

export interface AppsList {
  /** The plugins with tools, once listed. */
  apps?: Plugin[];
  /** Why they could not be listed. */
  refused?: string;
}

export const AppsEvent = eventUnion(AppsListed, AppsRefused);
type AppsEvent = z.infer<typeof AppsEvent>;

export function reduceApps(list: AppsList, event: AppsEvent): AppsList {
  switch (event.type) {
    case AppsListed.name:
      return { apps: event.payload.plugins };
    case AppsRefused.name:
      return { ...list, refused: event.payload.reason };
  }
}

export const appsCommands = { ListApps };

export const appsHandlers = [listApps];

export const noApps = (): AppsList => ({});

export const appsStore = createStore({
  commands: appsCommands,
  handlers: appsHandlers,
  events: AppsEvent,
  initial: noApps(),
  reduce: (list, event) => reduceApps(list, event as AppsEvent),
  failed: AppsRefused,
});

export const {
  StoreProvider: AppsProvider,
  useStore: useApps,
  useCommands: useAppsCommands,
} = appsStore;
