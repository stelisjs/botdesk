import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { chatProjection } from "stelisjs";
import { ShowChat, type PendingCommand } from "stelisjs/events";
import type { Chats } from "stelisjs/react";
import { afterEach, expect, test, vi } from "vitest";
import type { Feed, Post } from "../../projections/feed.ts";
import { Bots } from "../../ui/botbook/Bots.tsx";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({
  feed: { posts: [] } as Feed,
  chats: {} as Chats,
}));
const sent = vi.hoisted(() => [] as PendingCommand[]);

vi.mock("../../ui/botbook/store.ts", () => ({
  useStore: <Selected,>(select: (feed: Feed) => Selected) => select(state.feed),
}));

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
}));

let root: Root | undefined;

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  sent.length = 0;
  history.replaceState(null, "", "/");
  document.body.innerHTML = "";
});

function render(chats: Partial<Chats>, posts: Post[] = []) {
  state.feed = { posts };
  state.chats = { ...chatProjection.initial(), ...chats };
  history.replaceState(null, "", "/bots");
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root!.render(<Bots />));
  return container;
}

const instance = (
  id: string,
  name: string,
  plugins: string[] = [],
): Chats["instances"][string] => ({
  id,
  name,
  avatar: "curious-lion",
  template: "claude",
  config: { model: "sonnet", effort: "medium" },
  plugins,
  version: 1,
  triggers: [],
});

const post = (bot: string, messageId: string): Post => ({
  bot,
  text: "A post.",
  channelId: `dm-${bot}`,
  messageId,
  postedAt: new Date(2026, 11, 7, 7, 2).toISOString(),
});

const button = (name: string) =>
  [...document.querySelectorAll("button")].find(
    (each) => each.textContent?.trim() === name,
  )!;

test("the Bots page with no bot says you make one in the chat, and New bot opens the chat's form", async () => {
  const page = render({});

  expect(page.textContent).toContain("No bots yet");
  expect(page.textContent).toContain("You make a bot in the chat.");
  await act(async () => button("New bot").click());
  expect(sent).toEqual([ShowChat.create({ screen: "chat", newBot: true })]);
});

test("the Bots page has a card for each bot, in the chat's order, with its posts and apps, and a card opens its page", async () => {
  const page = render(
    {
      bots: ["hunter", "concierge", "scout"],
      instances: {
        scout: instance("scout", "Scout", ["database"]),
        hunter: instance("hunter", "Hunter"),
      },
    },
    [post("scout", "m-2"), post("hunter", "m-1"), post("scout", "m-0")],
  );

  const cards = [...page.querySelectorAll('ul[aria-label="Bots"] a')];
  expect(cards.map((card) => card.textContent)).toEqual([
    "Hunter1 post",
    "Scout2 posts · database",
  ]);
  expect(cards.map((card) => card.querySelector("svg"))).toEqual([
    expect.any(SVGElement),
    expect.any(SVGElement),
  ]);
  expect(cards.map((card) => card.getAttribute("href"))).toEqual([
    "/bots/hunter",
    "/bots/scout",
  ]);

  await act(async () => (cards[1] as HTMLElement).click());
  expect(location.pathname).toBe("/bots/scout");

  await act(async () => button("New bot").click());
  expect(sent).toEqual([ShowChat.create({ screen: "chat", newBot: true })]);
});
