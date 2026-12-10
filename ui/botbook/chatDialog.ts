import { CloseChat, CloseChatWindow, ShowChat } from "stelisjs/events";
import type { Chats } from "stelisjs/react";
import type { Route } from "./route.ts";

/** What `stelis.ShowChat` asked the chat to show, as the chat's store holds it. */
export interface ChatView {
  screen: string;
  chat: {
    bot?: string;
    channel?: string;
    settings: boolean;
    newBot: boolean;
    newChannel: boolean;
  };
}

/**
 * The Messages page for the conversation the chat was asked to show. Undefined for what only the
 * chat's dialog has: making a bot or a channel, a bot's settings, and the workflows and plugins
 * screens.
 */
export function messagesFor(
  { screen, chat }: ChatView,
  direct: Chats["direct"],
): Extract<Route, { page: "messages" }> | undefined {
  if (screen !== "chat" || chat.settings || chat.newBot || chat.newChannel) {
    return undefined;
  }
  const channel =
    chat.channel ?? (chat.bot === undefined ? undefined : direct[chat.bot]);
  return channel === undefined
    ? { page: "messages" }
    : { page: "messages", channel };
}

interface PageStore {
  system: boolean;
  commands: string[];
  state(): unknown;
  dispatch(type: string, payload: object): Promise<unknown>;
}

/**
 * The `<Chat>`'s own store. Stelis keeps every store on the page under `__stelis__` to route
 * commands between them; `<Chat>` has no prop that says what a `stelis.ShowChat` asked for, such as
 * the conversation a chat window's expand button opens, so this reads it from there.
 */
function chatStore(): PageStore | undefined {
  const page = (globalThis as { __stelis__?: { stores: PageStore[] } })
    .__stelis__;
  return page?.stores.find(
    (store) => store.system && store.commands.includes(ShowChat.name),
  );
}

/**
 * Called when the chat asks to open its dialog. A conversation goes to the Messages page instead:
 * the dialog is closed again, as is the chat window it was expanded from, and the page's route is
 * returned. Undefined when the dialog should open.
 */
export function takeToMessages(direct: Chats["direct"]): Route | undefined {
  const store = chatStore();
  if (store === undefined) {
    return undefined;
  }
  const to = messagesFor(store.state() as ChatView, direct);
  if (to !== undefined) {
    void store.dispatch(CloseChat.name, {});
    if (to.channel !== undefined) {
      void store.dispatch(CloseChatWindow.name, { channel: to.channel });
    }
  }
  return to;
}
