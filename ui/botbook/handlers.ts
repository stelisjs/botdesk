import { CloseChatWindow, defineUiHandler, ShowChat } from "stelisjs/events";
import { CloseConversationWindow, ShowConversation } from "./commands.ts";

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
