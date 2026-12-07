import type { Chats } from "stelisjs";
import {
  ChannelMessageReceived,
  ChannelMessageSent,
  ChannelOpened,
  DynamicBotCreated,
  DynamicBotUpdated,
  eventUnion,
} from "stelisjs/events";
import { createStore, type ChatEntry } from "stelisjs/react";
import type { z } from "zod";

const ChatEvent = eventUnion(
  ChannelOpened,
  ChannelMessageReceived,
  ChannelMessageSent,
  DynamicBotCreated,
  DynamicBotUpdated,
);
type ChatEvent = z.infer<typeof ChatEvent>;

export type ChatState = Pick<Chats, "chats" | "direct" | "instances">;

export const emptyChats = (): ChatState => ({
  chats: {},
  direct: {},
  instances: {},
});

function append(state: ChatState, channelId: string, entry: ChatEntry) {
  const entries = state.chats[channelId];
  return entries === undefined
    ? state
    : { ...state, chats: { ...state.chats, [channelId]: [...entries, entry] } };
}

export function reduceChats(state: ChatState, event: ChatEvent): ChatState {
  switch (event.type) {
    case "stelis.ChannelOpened": {
      const { channelId, bots, direct } = event.payload;
      const chats = state.chats[channelId]
        ? state.chats
        : { ...state.chats, [channelId]: [] };
      if (!direct) {
        return { ...state, chats };
      }
      const latest = { ...state.direct };
      for (const { bot } of bots) {
        latest[bot] = channelId;
      }
      return { ...state, chats, direct: latest };
    }
    case "stelis.ChannelMessageReceived": {
      const { channelId, messageId, threadId, content } = event.payload;
      return append(state, channelId, {
        id: messageId,
        from: "user",
        text: content,
        ...(threadId ? { threadId } : {}),
      });
    }
    case "stelis.ChannelMessageSent": {
      const { channelId, authorId, messageId, threadId, content, notice } =
        event.payload;
      return append(state, channelId, {
        id: messageId,
        from: "bot",
        authorId,
        text: content,
        ...(notice ? { notice } : {}),
        ...(threadId ? { threadId } : {}),
      });
    }
    case "stelis.DynamicBotCreated":
    case "stelis.DynamicBotUpdated": {
      const { id } = event.payload;
      const version = (state.instances[id]?.version ?? 0) + 1;
      return {
        ...state,
        instances: { ...state.instances, [id]: { ...event.payload, version } },
      };
    }
  }
}

export const chats = createStore({
  commands: {},
  handlers: [],
  events: ChatEvent,
  initial: emptyChats(),
  reduce: reduceChats,
  snapshot: "stelis.chat",
});

export const { StoreProvider: ChatsProvider, useStore: useChats } = chats;

export const repliesTo = (
  { chats }: ChatState,
  channelId: string,
  messageId: string,
) =>
  (chats[channelId] ?? []).filter(
    (entry) =>
      entry.threadId === messageId &&
      (entry.from === "user" || entry.from === "bot") &&
      entry.notice === undefined,
  ).length;
