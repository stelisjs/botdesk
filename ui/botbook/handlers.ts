import {
  CloseChatWindow,
  defineUiHandler,
  OpenChatWindow,
  ShowChat,
} from "stelisjs/events";
import {
  CloseConversationWindow,
  OpenChat,
  OpenConversation,
  ShowConversation,
} from "./commands.ts";

export const openChat = defineUiHandler({
  trigger: OpenChat,
  handler: async (_, { sendCommand }) => {
    await sendCommand(ShowChat.create({ screen: "chat" }));
  },
});

export const openConversation = defineUiHandler({
  trigger: OpenConversation,
  handler: async ({ payload }, { sendCommand }) => {
    await sendCommand(OpenChatWindow.create(payload));
  },
});

export const showConversation = defineUiHandler({
  trigger: ShowConversation,
  handler: async ({ payload }, { sendCommand }) => {
    await sendCommand(ShowChat.create({ screen: "chat", ...payload }));
  },
});

export const closeConversationWindow = defineUiHandler({
  trigger: CloseConversationWindow,
  handler: async ({ payload }, { sendCommand }) => {
    await sendCommand(CloseChatWindow.create(payload));
  },
});
