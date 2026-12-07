import { createStore } from "stelisjs/react";
import { emptyFeed, FeedEvent, reduceFeed } from "../../projections/feed.ts";

export const store = createStore({
  commands: {},
  handlers: [],
  events: FeedEvent,
  initial: emptyFeed(),
  reduce: (feed, event, envelope) =>
    envelope === undefined ? feed : reduceFeed(feed, event, envelope),
  snapshot: "feed",
});

export const { StoreProvider, useStore, useCommands } = store;
