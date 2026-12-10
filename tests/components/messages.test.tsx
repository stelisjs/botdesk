import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { chatProjection } from "stelisjs";
import { ShowChat, type PendingCommand } from "stelisjs/events";
import type { ChatConversationProps, Chats } from "stelisjs/react";
import { afterEach, expect, test, vi } from "vitest";
import { Messages } from "../../ui/botbook/Messages.tsx";
import { useRoute } from "../../ui/botbook/route.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({ chats: {} as Chats }));
const sent = vi.hoisted(() => [] as PendingCommand[]);

vi.mock("../../ui/botbook/profileStore.ts", async (original) => {
  const actual =
    await original<typeof import("../../ui/botbook/profileStore.ts")>();
  const { fakeStore } = await import("./fakeStore.ts");
  const store = fakeStore({
    commands: actual.profileCommands,
    handlers: actual.profileHandlers,
    reduce: actual.reduceProfile,
    initial: actual.emptyProfile,
    sendCommand: async (command) => {
      sent.push(command);
      return { status: "done" };
    },
    query: async () => ({}),
  });
  return {
    ...actual,
    useProfile: store.useStore,
    useProfileCommands: store.useCommands,
  };
});

vi.mock("stelisjs/react", async (original) => ({
  ...(await original<typeof import("stelisjs/react")>()),
  useChats: <Selected,>(select: (chats: Chats) => Selected) =>
    select(state.chats),
  ChatConversation: ({ bot, channelId }: ChatConversationProps) => (
    <div
      data-testid="conversation"
      data-bot={bot}
      data-channel={channelId ?? "direct"}
    />
  ),
}));

let root: Root | undefined;

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  sent.length = 0;
  history.replaceState(null, "", "/");
  document.body.innerHTML = "";
});

function MessagesAtRoute() {
  const route = useRoute();
  return (
    <Messages open={route.page === "messages" ? route.channel : undefined} />
  );
}

function render(path: string, chats: Partial<Chats>) {
  state.chats = { ...chatProjection.initial(), ...chats };
  history.replaceState(null, "", path);
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root!.render(<MessagesAtRoute />));
  return container;
}

const instance = (id: string, name: string): Chats["instances"][string] => ({
  id,
  name,
  avatar: "curious-lion",
  template: "claude",
  config: { model: "sonnet", effort: "medium" },
  plugins: [],
  version: 1,
});

const chats: Partial<Chats> = {
  bots: ["scout", "hunter"],
  instances: {
    scout: instance("scout", "Scout"),
    hunter: instance("hunter", "Hunter"),
  },
  direct: { scout: "dm-scout", hunter: "dm-hunter" },
  channels: [
    {
      channelId: "launch",
      name: "Launch",
      bots: [{ bot: "hunter", notify: "all" }],
    },
  ],
  chats: {
    "dm-scout": [
      { id: "1", from: "bot", text: "Hello!" },
      { id: "2", from: "user", text: "Find me a **flat**" },
    ],
    "dm-hunter": [{ id: "3", from: "bot", text: "Ready when you are." }],
  },
};

const rows = (page: HTMLElement) => [
  ...page.querySelectorAll<HTMLAnchorElement>(
    'section[aria-label="Conversations"] li a',
  ),
];

const conversation = () =>
  document.querySelector<HTMLElement>('[data-testid="conversation"]');

test("lists each bot's direct message, then each channel, with the last thing said", () => {
  const page = render("/messages", chats);

  expect(rows(page).map((each) => each.textContent)).toEqual([
    "ScoutYou: Find me a flat",
    "HunterReady when you are.",
    "Launch",
  ]);
  expect(rows(page).map((each) => each.getAttribute("href"))).toEqual([
    "/messages/dm-scout",
    "/messages/dm-hunter",
    "/messages/launch",
  ]);
  expect(conversation()).toBeNull();
  expect(page.textContent).toContain("Your messages");
});

test("a click on a conversation opens it beside the list", async () => {
  const page = render("/messages", chats);

  await act(async () => rows(page)[0]!.click());

  expect(location.pathname).toBe("/messages/dm-scout");
  expect(rows(page)[0]!.getAttribute("aria-current")).toBe("page");
  expect(conversation()?.dataset).toMatchObject({
    bot: "scout",
    channel: "direct",
  });
});

test("a channel opens with its first bot", () => {
  render("/messages/launch", chats);

  expect(conversation()?.dataset).toMatchObject({
    bot: "hunter",
    channel: "launch",
  });
});

test("search narrows the list by name", async () => {
  const page = render("/messages", chats);
  const search = page.querySelector<HTMLInputElement>('input[type="search"]')!;

  await act(async () => {
    const set = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!;
    set.call(search, "hun");
    search.dispatchEvent(new Event("input", { bubbles: true }));
  });

  expect(rows(page).map((each) => each.textContent)).toEqual([
    "HunterReady when you are.",
  ]);
});

test("with nothing open, New bot opens the chat to make one", async () => {
  const page = render("/messages", chats);
  const button = [...page.querySelectorAll("button")].find(
    (each) => each.textContent === "New bot",
  )!;

  await act(async () => button.click());

  expect(sent).toEqual([ShowChat.create({ screen: "chat", newBot: true })]);
});
