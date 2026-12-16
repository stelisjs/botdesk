import { eventUnion, uiEvent } from "stelisjs/events";
import { createStore } from "stelisjs/react";
import { z } from "zod";
import {
  AddSource,
  ChangeSource,
  CheckSource,
  RemoveSource,
} from "../commands.ts";
import {
  NewsEvent,
  noNews,
  reduceNews,
  type NewsPage as News,
} from "../projection.ts";

export const NewsRefused = uiEvent(
  "NewsRefused",
  z.object({ reason: z.string() }),
);

/** The News page; without `sources` until the page has the `news` snapshot. */
export type NewsPage = Partial<News> & {
  /** Why the server refused what the page last asked. */
  refused?: string;
};

export const newsStore = createStore({
  commands: { AddSource, ChangeSource, RemoveSource, CheckSource },
  handlers: [],
  events: eventUnion(NewsEvent, NewsRefused),
  initial: {} as NewsPage,
  reduce: (page, event, envelope): NewsPage => {
    if (event.type === NewsRefused.name) {
      return { ...page, refused: event.payload.reason };
    }
    if (envelope === undefined) {
      return page;
    }
    const { refused: _, ...news } = page;
    return reduceNews({ ...noNews(), ...news }, event, envelope);
  },
  snapshot: "news",
  failed: NewsRefused,
});

export const {
  StoreProvider: NewsProvider,
  useStore: useNews,
  useCommands: useNewsCommands,
} = newsStore;
