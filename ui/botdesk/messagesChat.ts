import { useEffect, useRef } from "react";
import { useChats, type ChatProps, type Chats, type ChatShown } from "stelisjs/react";
import { navigate, type Route } from "./route.ts";
import { useCommands } from "./store.ts";

/** The bot whose direct message is the channel. */
export const directBot = (chats: Chats, channel: string) =>
  Object.entries(chats.direct).find(([, direct]) => direct === channel)?.[0];

const isChannel = (chats: Chats, channel: string) =>
  chats.channels.some((each) => each.channelId === channel);

/**
 * The channel of the conversation the chat shows. Undefined for a form, a bot's settings, another
 * screen, or a direct message that has no channel yet: those keep the page's address.
 */
export const shownChannel = (shown: ChatShown) =>
  "channelId" in shown ? shown.channelId : undefined;

type ChatPlacement = Pick<
  ChatProps,
  "launcher" | "open" | "onOpenChange" | "onShow"
>;

/**
 * How the Stelis chat sits on the route. On the Messages page it is the page, and the address
 * follows the conversation it shows: `/messages/<channel>` asks the chat for that conversation, and
 * picking another in the chat changes the address. On every other page it is the dock of chat
 * windows, and what would open its dialog, such as a window's expand button, goes to the Messages
 * page instead.
 */
export function useChatPlacement(route: Route): ChatPlacement {
  const messages = route.page === "messages";
  const channel = messages ? route.channel : undefined;
  const bot = useChats((chats) =>
    channel === undefined ? undefined : directBot(chats, channel),
  );
  const known = useChats(
    (chats) => channel !== undefined && isChannel(chats, channel),
  );
  const loaded = useChats((chats) => Object.keys(chats.chats).length > 0);
  const { ShowConversation, CloseConversationWindow } = useCommands();
  /** The address's conversation, once the chat has been asked to show it. */
  const asked = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (channel === undefined) {
      asked.current = undefined;
    } else if (bot !== undefined) {
      asked.current = channel;
      void ShowConversation({ bot });
    } else if (known) {
      asked.current = channel;
      void ShowConversation({ channel });
    } else if (loaded) {
      navigate({ page: "messages" }, { replace: true });
    }
  }, [channel, bot, known, loaded]);

  if (!messages) {
    return {
      launcher: "dock",
      open: false,
      onOpenChange: (open) => {
        if (open) {
          navigate({ page: "messages" });
        }
      },
    };
  }
  return {
    launcher: "page",
    onShow: (shown) => {
      const showing = shownChannel(shown);
      if (showing === undefined) {
        return;
      }
      void CloseConversationWindow({ channel: showing });
      // Until the chat shows the address's conversation, what it shows is its own first pick.
      if (
        showing === channel ||
        (channel !== undefined && asked.current !== channel)
      ) {
        return;
      }
      navigate(
        { page: "messages", channel: showing },
        { replace: channel === undefined },
      );
    },
  };
}
