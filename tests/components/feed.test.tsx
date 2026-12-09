import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { chatProjection } from "stelisjs";
import { OpenChatWindow, ShowChat, type PendingCommand } from "stelisjs/events";
import type { Chats } from "stelisjs/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Feed, Post } from "../../projections/feed.ts";
import { Feed as FeedPage } from "../../ui/botbook/Feed.tsx";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({
  feed: { posts: [] } as Feed,
  chats: {} as Chats,
}));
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
    useStore: <Selected,>(select: (feed: Feed) => Selected) =>
      select(state.feed),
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

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 7, 16, 30));
});

afterEach(() => {
  act(() => root?.unmount());
  history.replaceState(null, "", "/");
  root = undefined;
  sent.length = 0;
  vi.useRealTimers();
  document.body.innerHTML = "";
});

function render(feed: Feed, chats: Partial<Chats> = {}) {
  state.feed = feed;
  state.chats = { ...chatProjection.initial(), ...chats };
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root!.render(<FeedPage />));
  return container;
}

const button = (name: string) =>
  [...document.querySelectorAll("button")].find(
    (each) =>
      each.getAttribute("aria-label") === name ||
      each.textContent?.trim() === name,
  ) as HTMLElement;

type Instance = Chats["instances"][string];

const bot = (
  id: string,
  name: string,
  avatar: Instance["avatar"],
): Instance => ({
  id,
  name,
  avatar,
  template: "claude",
  config: {},
  plugins: [],
  version: 1,
});

const post = (fields: Partial<Post> & Pick<Post, "bot">): Post => ({
  text: "A post.",
  channelId: `dm-${fields.bot}`,
  messageId: `m-${fields.bot}`,
  postedAt: new Date(2026, 11, 7, 7, 2).toISOString(),
  ...fields,
});

const reply = (id: string, threadId: string, from: "user" | "bot") => ({
  id,
  from,
  text: "A reply.",
  threadId,
});

test("the empty feed says bots post here and opens the chat", async () => {
  const page = render({ posts: [] });

  expect(page.textContent).toContain("Your bots post here");
  await act(async () => button("Open the chat").click());
  expect(sent).toEqual([ShowChat.create({ screen: "chat" })]);
});

test("a feed shows each bot's posts newest first, under its face and name", async () => {
  const page = render(
    {
      posts: [
        post({
          bot: "scout",
          text: "The one worth your time is about **archiving old streams**.",
        }),
        post({
          bot: "chef",
          text: "Planned the week:\n\n- soup\n- bread",
          postedAt: new Date(2026, 11, 6, 19, 45).toISOString(),
        }),
      ],
    },
    {
      direct: { scout: "dm-scout", chef: "dm-chef" },
      instances: {
        scout: bot("scout", "Scout", "curious-lion"),
        chef: bot("chef", "Chef", "happy-octagon"),
      },
    },
  );

  const posts = [...page.querySelectorAll("article")];
  expect(
    posts.map((each) => each.querySelector("header")?.textContent),
  ).toEqual(["Scout07:02", "Chefyesterday"]);
  expect(
    posts.map((each) => each.querySelector('[aria-label$="\'s page"] svg')),
  ).toEqual([expect.any(SVGElement), expect.any(SVGElement)]);
  expect(posts[0]!.querySelector("strong")?.textContent).toBe(
    "archiving old streams",
  );
  expect(
    [...posts[1]!.querySelectorAll("li")].map((item) => item.textContent),
  ).toEqual(["soup", "bread"]);
});

test("a post's face and name in the feed open the bot's page", async () => {
  const page = render(
    { posts: [post({ bot: "scout" }), post({ bot: "chef", messageId: "m-c" })] },
    {
      instances: {
        scout: bot("scout", "Scout", "curious-lion"),
        chef: bot("chef", "Chef", "happy-octagon"),
      },
    },
  );
  const link = (name: string) =>
    [...page.querySelectorAll("a")].find(
      (each) =>
        each.getAttribute("aria-label") === name || each.textContent === name,
    )!;

  expect(link("Scout's page").getAttribute("href")).toBe("/bots/scout");
  await act(async () => link("Scout's page").click());
  expect(location.pathname).toBe("/bots/scout");
  await act(async () => link("Chef").click());
  expect(location.pathname).toBe("/bots/chef");
  expect(sent).toEqual([]);
});

test("a post with no replies says Comment, one with three says 3 comments, and each opens its thread", async () => {
  render(
    {
      posts: [
        post({ bot: "scout", messageId: "m-2" }),
        post({ bot: "scout", messageId: "m-1" }),
      ],
    },
    {
      direct: { scout: "dm-scout" },
      instances: { scout: bot("scout", "Scout", "curious-lion") },
      chats: {
        "dm-scout": [
          { id: "m-1", from: "bot", authorId: "scout", text: "A post." },
          { id: "m-2", from: "bot", authorId: "scout", text: "A post." },
          reply("r-1", "m-1", "user"),
          { id: "t-1", from: "tool", text: "Read a file", threadId: "m-1" },
          reply("r-2", "m-1", "bot"),
          reply("r-3", "m-1", "user"),
        ],
      },
    },
  );

  expect(button("Comment")).toBeDefined();
  await act(async () => button("3 comments").click());
  await act(async () => button("Comment").click());
  expect(sent).toEqual([
    OpenChatWindow.create({ channel: "dm-scout", thread: "m-1" }),
    OpenChatWindow.create({ channel: "dm-scout", thread: "m-2" }),
  ]);
});
