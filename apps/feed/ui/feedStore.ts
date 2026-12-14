import {
  defineUiHandler,
  OpenChatWindow,
  ShowChat,
  uiCommand,
} from "stelisjs/events";
import { createStore } from "stelisjs/react";
import { z } from "zod";
import { emptyFeed, FeedEvent, reduceFeed } from "../projection.ts";

/** Opens the chat's form for a new bot. */
export const NewBot = uiCommand("NewBot", z.object({}));

/** Opens a conversation in a window of the chat's dock. */
export const OpenConversation = uiCommand(
  "OpenConversation",
  z.object({ channel: z.string().min(1) }),
);

export const newBot = defineUiHandler({
  trigger: NewBot,
  handler: async (_, { sendCommand }) => {
    await sendCommand(ShowChat.create({ screen: "chat", newBot: true }));
  },
});

export const openConversation = defineUiHandler({
  trigger: OpenConversation,
  handler: async ({ payload }, { sendCommand }) => {
    await sendCommand(OpenChatWindow.create(payload));
  },
});

export const feedCommands = { NewBot, OpenConversation };

export const feedHandlers = [newBot, openConversation];

export const feedStore = createStore({
  commands: feedCommands,
  handlers: feedHandlers,
  events: FeedEvent,
  initial: emptyFeed(),
  reduce: (feed, event, envelope) =>
    envelope === undefined ? feed : reduceFeed(feed, event, envelope),
  snapshot: "feed",
});

export const {
  StoreProvider: FeedProvider,
  useStore: useFeed,
  useCommands: useFeedCommands,
} = feedStore;
