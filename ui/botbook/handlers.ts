import { defineUiHandler, OpenChatWindow, ShowChat } from "stelisjs/events";
import { OpenChat, OpenConversation } from "./commands.ts";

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
