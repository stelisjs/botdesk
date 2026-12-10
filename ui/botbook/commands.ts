import { uiCommand } from "stelisjs/events";
import { z } from "zod";

export const OpenChat = uiCommand("OpenChat", z.object({}));

export const OpenConversation = uiCommand(
  "OpenConversation",
  z.object({ channel: z.string().min(1) }),
);

/** Shows a conversation in the chat: a direct message by its bot, a channel by its id. */
export const ShowConversation = uiCommand(
  "ShowConversation",
  z.object({
    bot: z.string().min(1).optional(),
    channel: z.string().min(1).optional(),
  }),
);

/** Closes the dock's window of a conversation, as the Messages page shows it in full. */
export const CloseConversationWindow = uiCommand(
  "CloseConversationWindow",
  z.object({ channel: z.string().min(1) }),
);
