import { defineUiHandler, OpenChatWindow, ShowChat } from "stelisjs/events";
import { OpenChat, OpenDirectMessage, OpenThread } from "./commands.ts";

export const openChat = defineUiHandler({
  trigger: OpenChat,
  handler: async (_, { sendCommand }) => {
    await sendCommand(ShowChat.create({ screen: "chat" }));
  },
});

export const openThread = defineUiHandler({
  trigger: OpenThread,
  handler: async ({ payload }, { sendCommand }) => {
    await sendCommand(OpenChatWindow.create(payload));
  },
});

export const openDirectMessage = defineUiHandler({
  trigger: OpenDirectMessage,
  handler: async ({ payload }, { sendCommand }) => {
    await sendCommand(OpenChatWindow.create(payload));
  },
});
