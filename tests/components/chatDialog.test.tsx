import { expect, test } from "vitest";
import { messagesFor, type ChatView } from "../../ui/botbook/chatDialog.ts";

const view = (chat: Partial<ChatView["chat"]>, screen = "chat"): ChatView => ({
  screen,
  chat: { settings: false, newBot: false, newChannel: false, ...chat },
});

const direct = { scout: "dm-scout" };

test("a bot's direct message, or a channel, opens on the Messages page", () => {
  expect(messagesFor(view({ bot: "scout" }), direct)).toEqual({
    page: "messages",
    channel: "dm-scout",
  });
  expect(
    messagesFor(view({ bot: "hunter", channel: "launch" }), direct),
  ).toEqual({
    page: "messages",
    channel: "launch",
  });
});

test("the chat with nothing picked, or a bot with no direct message yet, opens the Messages page", () => {
  expect(messagesFor(view({}), direct)).toEqual({ page: "messages" });
  expect(messagesFor(view({ bot: "hunter" }), direct)).toEqual({
    page: "messages",
  });
});

test("forms, settings and the other screens stay in the chat's dialog", () => {
  expect(messagesFor(view({ newBot: true }), direct)).toBeUndefined();
  expect(messagesFor(view({ newChannel: true }), direct)).toBeUndefined();
  expect(
    messagesFor(view({ bot: "scout", settings: true }), direct),
  ).toBeUndefined();
  expect(messagesFor(view({}, "workflows"), direct)).toBeUndefined();
  expect(messagesFor(view({}, "settings"), direct)).toBeUndefined();
});
