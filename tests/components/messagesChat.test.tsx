import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { chatProjection } from "stelisjs";
import {
  CloseChatWindow,
  ShowChat,
  type PendingCommand,
} from "stelisjs/events";
import type { ChatShown, Chats } from "stelisjs/react";
import { afterEach, expect, test, vi } from "vitest";
import { useChatPlacement } from "../../ui/botbook/messagesChat.ts";
import { navigate, useRoute } from "../../ui/botbook/route.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({ chats: {} as Chats }));
const sent = vi.hoisted(() => [] as PendingCommand[]);

vi.mock("../../ui/botbook/store.ts", async () => {
  const { uiHandlers } = await import("stelisjs/events");
  const commands = await import("../../ui/botbook/commands.ts");
  const handlers = uiHandlers(
    Object.values(await import("../../ui/botbook/handlers.ts")),
  );
  const context = {
    sendCommand: async (command: PendingCommand) => {
      sent.push(command);
      return { status: "done" };
    },
  };
  return {
    useCommands: () =>
      new Proxy(
        {},
        {
          get:
            (_, name: keyof typeof commands) =>
            (payload = {}) =>
              void handlers.dispatch(
                commands[name].create(payload as never),
                context as never,
              ),
        },
      ),
  };
});

vi.mock("stelisjs/react", async (original) => ({
  ...(await original<typeof import("stelisjs/react")>()),
  useChats: <Selected,>(select: (chats: Chats) => Selected) =>
    select(state.chats),
}));

let root: Root | undefined;
let placement: ReturnType<typeof useChatPlacement> | undefined;

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  placement = undefined;
  sent.length = 0;
  history.replaceState(null, "", "/");
  document.body.innerHTML = "";
});

function Placed() {
  placement = useChatPlacement(useRoute());
  return null;
}

const chats: Partial<Chats> = {
  bots: ["scout"],
  direct: { scout: "dm-scout" },
  channels: [{ channelId: "launch", name: "Launch", bots: [] }],
  chats: { "dm-scout": [], launch: [] },
};

function render(path: string, loaded: Partial<Chats> = chats) {
  state.chats = { ...chatProjection.initial(), ...loaded };
  history.replaceState(null, "", path);
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root!.render(<Placed />));
}

const show = (shown: ChatShown) => act(async () => placement!.onShow!(shown));

test("a direct message's address asks the chat for its bot, and a channel's for the channel", async () => {
  render("/messages/dm-scout");
  expect(placement!.launcher).toBe("page");
  expect(sent).toEqual([ShowChat.create({ screen: "chat", bot: "scout" })]);

  sent.length = 0;
  await act(async () => navigate({ page: "messages", channel: "launch" }));
  expect(sent).toEqual([ShowChat.create({ screen: "chat", channel: "launch" })]);
});

test("picking a conversation in the chat changes the address and closes its window in the dock", async () => {
  render("/messages/dm-scout");
  await show({ screen: "chat", bot: "scout", channelId: "dm-scout" });
  sent.length = 0;
  const before = history.length;

  await show({ screen: "chat", channelId: "launch" });

  expect(location.pathname).toBe("/messages/launch");
  expect(history.length).toBe(before + 1);
  expect(sent).toEqual([
    CloseChatWindow.create({ channel: "launch" }),
    ShowChat.create({ screen: "chat", channel: "launch" }),
  ]);
});

test("the chat's own first pick does not replace the address's conversation", async () => {
  render("/messages/launch", { ...chats, chats: {}, channels: [], direct: {} });

  await show({ screen: "chat", bot: "scout", channelId: "dm-scout" });
  expect(location.pathname).toBe("/messages/launch");

  state.chats = { ...chatProjection.initial(), ...chats };
  act(() => root!.render(<Placed />));
  expect(sent.at(-1)).toEqual(
    ShowChat.create({ screen: "chat", channel: "launch" }),
  );
  await show({ screen: "chat", channelId: "launch" });
  expect(location.pathname).toBe("/messages/launch");
});

test("on /messages the conversation the chat opens on takes the address in place of it", async () => {
  render("/messages");
  const before = history.length;

  await show({ screen: "chat", bot: "scout", channelId: "dm-scout" });

  expect(location.pathname).toBe("/messages/dm-scout");
  expect(history.length).toBe(before);
});

test("forms, a bot's settings and the other screens keep the address", async () => {
  render("/messages/dm-scout");
  await show({ screen: "chat", bot: "scout", channelId: "dm-scout" });

  await show({ screen: "chat", form: "new-bot" });
  await show({ screen: "chat", settings: "scout" });
  await show({ screen: "workflows" });
  await show({ screen: "chat", bot: "hunter" });

  expect(location.pathname).toBe("/messages/dm-scout");
});

test("an address for a conversation the chats do not have goes to /messages", () => {
  render("/messages/gone");

  expect(location.pathname).toBe("/messages");
  expect(sent).toEqual([]);
});

test("on another page the chat is the dock, and opening its dialog goes to the Messages page", async () => {
  render("/feed");
  expect(placement).toMatchObject({ launcher: "dock", open: false });
  expect(placement!.onShow).toBeUndefined();

  await act(async () => placement!.onOpenChange!(true));

  expect(location.pathname).toBe("/messages");
});

test("an address that is no page is the Messages page", () => {
  render("/");
  expect(placement!.launcher).toBe("page");

  act(() => root?.unmount());
  render("/bots/scout");
  expect(placement!.launcher).toBe("page");
});
