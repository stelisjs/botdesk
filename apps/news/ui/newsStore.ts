import { createStore } from "stelisjs/react";
import {
  NewsEvent,
  noFrontPage,
  reduceFrontPage,
  type FrontPage,
} from "../projection.ts";

/** The front page; without `edition` until the page has the `news` snapshot. */
export type NewsPage = Partial<FrontPage>;

export const newsStore = createStore({
  commands: {},
  handlers: [],
  events: NewsEvent,
  initial: {} as NewsPage,
  reduce: (page, event, envelope) =>
    envelope === undefined
      ? page
      : reduceFrontPage(noFrontPage(), event, envelope),
  snapshot: "news",
});

export const { StoreProvider: NewsProvider, useStore: useNews } = newsStore;
