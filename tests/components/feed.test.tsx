import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { chatProjection } from "stelisjs";
import { OpenChatWindow, ShowChat, type PendingCommand } from "stelisjs/events";
import type { Chats } from "stelisjs/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Activity, Said } from "../../projections/activity.ts";
import type { Feed, Post } from "../../projections/feed.ts";
import { Feed as FeedPage } from "../../ui/botbook/Feed.tsx";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({
  feed: { posts: [] } as Feed,
  chats: {} as Chats,
  activity: { latest: [] } as Activity,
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
  return { ...actual, useProfileCommands: store.useCommands };
});

vi.mock("../../ui/botbook/activityStore.ts", () => ({
  useActivity: <Selected,>(select: (activity: Activity) => Selected) =>
    select(state.activity),
}));

vi.mock("stelisjs/react", async (original) => ({
  ...(await original<typeof import("stelisjs/react")>()),
  useChats: <Selected,>(select: (chats: Chats) => Selected) =>
    select(state.chats),
  // Stands for the chat's comments, which have their own tests in Stelis.
  Comments: ({
    channelId,
    name,
    topic,
  }: {
    channelId: string;
    name: string;
    topic?: string;
  }) => (
    <div data-comments={channelId} data-topic={topic}>
      {name}
    </div>
  ),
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
  state.activity = { latest: [] };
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
  triggers: [],
});

const post = (fields: Partial<Post> & Pick<Post, "bot">): Post => ({
  text: "A post.",
  channelId: `dm-${fields.bot}`,
  messageId: `m-${fields.bot}`,
  postedAt: new Date(2026, 11, 7, 7, 2).toISOString(),
  ...fields,
});

const comment = (text: string, from: "user" | "bot" | "system") => ({
  id: text,
  from,
  text,
});

test("the empty feed says bots post here above the outlines of two posts, and Create a bot opens the chat's form", async () => {
  const page = render({ posts: [] });

  expect(page.textContent).toContain("Your bots post here");
  expect(page.querySelectorAll("article")).toHaveLength(0);
  expect(page.querySelectorAll('div.card[aria-hidden="true"]')).toHaveLength(2);
  await act(async () => button("Create a bot").click());
  expect(sent).toEqual([ShowChat.create({ screen: "chat", newBot: true })]);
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

const comments = (page: HTMLElement) =>
  [...page.querySelectorAll("[data-comments]")].map((each) => [
    each.getAttribute("data-comments"),
    each.textContent,
  ]);

test("a post's button shows its comments under it, in the channel named by its id and about the post, and hides them again", async () => {
  const page = render(
    {
      posts: [
        post({ bot: "scout", messageId: "m-2" }),
        post({
          bot: "chef",
          messageId: "m-1",
          text: "Planned the week.",
          gallery: [
            { picture: "https://example.com/soup.jpg", title: "Soup" },
          ],
        }),
      ],
    },
    {
      instances: {
        scout: bot("scout", "Scout", "curious-lion"),
        chef: bot("chef", "Chef", "happy-octagon"),
      },
    },
  );

  const buttons = [
    button("Comments on Scout's post"),
    button("Comments on Chef's post"),
  ];
  expect(buttons.map((each) => each.textContent)).toEqual([
    "Comment",
    "Comment",
  ]);
  expect(comments(page)).toEqual([]);

  await act(async () => buttons[1]!.click());
  expect(comments(page)).toEqual([["feed-m-1", "Chef's post"]]);
  expect(page.querySelector("[data-comments]")?.getAttribute("data-topic")).toBe(
    "The user's comments on a post @chef made to the feed.\n\nPlanned the week.\n\n- **Soup**",
  );
  expect(
    page.querySelector("[data-comments]")!.closest("article")?.querySelector("header")
      ?.textContent,
  ).toContain("Chef");
  expect(buttons.map((each) => each.getAttribute("aria-expanded"))).toEqual([
    "false",
    "true",
  ]);
  expect(sent).toEqual([]);

  await act(async () => buttons[1]!.click());
  expect(comments(page)).toEqual([]);
});

test("a post with comments says how many, counting what you and the bots said", () => {
  render(
    {
      posts: [
        post({ bot: "scout", messageId: "m-2" }),
        post({ bot: "scout", messageId: "m-1" }),
      ],
    },
    {
      instances: { scout: bot("scout", "Scout", "curious-lion") },
      chats: {
        "feed-m-2": [
          comment("the channel was opened", "system"),
          comment("Which one first?", "user"),
          comment("The archiving one.", "bot"),
        ],
        "feed-m-1": [comment("Thanks.", "user")],
      },
    },
  );

  expect(
    [...document.querySelectorAll('button[aria-label^="Comments on"]')].map(
      (each) => each.textContent,
    ),
  ).toEqual(["2 comments", "1 comment"]);
});

const section = (name: string) =>
  document.querySelector(`section[aria-label="${name}"]`) as HTMLElement | null;

const said = (fields: Partial<Said> & Pick<Said, "channelId">): Said => ({
  messageId: `m-${fields.channelId}`,
  text: "Said.",
  saidAt: new Date(2026, 11, 7, 16, 5).toISOString(),
  ...fields,
});

test("activity shows who posted where and when, and opens the conversation", async () => {
  state.activity = {
    latest: [
      said({
        channelId: "c-research",
        bot: "scout",
        text: "## Three write-ups\nThe best is on archiving.",
      }),
      said({
        channelId: "dm-chef",
        text: "What's for dinner?",
        saidAt: new Date(2026, 11, 6, 19, 0).toISOString(),
      }),
      said({
        channelId: "dm-scout",
        bot: "scout",
        text: "Done.",
        saidAt: new Date(2026, 10, 2, 9, 0).toISOString(),
      }),
    ],
  };
  render(
    { posts: [] },
    {
      instances: {
        scout: bot("scout", "Scout", "curious-lion"),
        chef: bot("chef", "Chef", "curious-lion"),
      },
      direct: { scout: "dm-scout", chef: "dm-chef" },
      channels: [
        {
          channelId: "c-research",
          name: "research",
          bots: [{ bot: "scout", notify: "all" }],
        },
      ],
    },
  );

  const activity = section("Activity")!;
  expect(
    [...activity.querySelectorAll("li")].map((item) => [
      item.querySelector("button")!.title,
      item.querySelector("time")!.textContent,
    ]),
  ).toEqual([
    ["Scout posted in #research: Three write-ups", "16:05"],
    ["You posted to Chef: What's for dinner?", "yesterday"],
    [
      "Scout posted to you: Done.",
      new Date(2026, 10, 2).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
      }),
    ],
  ]);
  await act(async () =>
    activity.querySelectorAll("button")[1]!.click(),
  );
  expect(sent).toEqual([OpenChatWindow.create({ channel: "dm-chef" })]);
});

test("until something is said, activity says what it will list, above the outlines of three rows", () => {
  render({ posts: [] });

  const activity = section("Activity")!;
  expect(activity.textContent).toBe(
    "ActivityWhat you and your bots say shows up here.",
  );
  expect(activity.querySelectorAll('li[aria-hidden="true"]')).toHaveLength(3);
  expect(activity.querySelector("button")).toBeNull();
  expect(section("Running now")).toBeNull();
});

test("a running session shows what you asked and the tool it runs, and opens its conversation", async () => {
  render(
    { posts: [] },
    {
      instances: { scout: bot("scout", "Scout", "curious-lion") },
      chats: {
        "dm-scout": [
          { id: "m-1", from: "bot", authorId: "scout", text: "Shall I start?" },
          {
            id: "u-1",
            from: "user",
            text: "## Onboarding checklist\nStart with the accounts.",
          },
          {
            id: "t-1",
            from: "tool",
            authorId: "scout",
            text: "Searching the web",
            tool: { name: "WebSearch", status: "running" },
          },
        ],
      },
      running: { "run-1": "dm-scout" },
      sessions: { "dm-scout": [{ runId: "run-1", bot: "scout" }] },
    },
  );

  const running = section("Running now")!;
  expect(running.textContent).toContain("Onboarding checklist");
  expect(running.textContent).toContain("Scout · Searching the web");
  await act(async () => running.querySelector("button")!.click());
  expect(sent).toEqual([
    OpenChatWindow.create({ channel: "dm-scout" }),
  ]);
});

const slides = [
  {
    picture: "https://example.com/archive.jpg",
    title: "Archiving old streams",
    description: "Four years of events moved to cold storage.",
    link: "https://example.com/archive",
  },
  { picture: "https://example.com/talk.jpg", title: "A talk on process managers" },
  { picture: "https://example.com/release.jpg", title: "A release" },
];

const dots = (page: HTMLElement) =>
  [...page.querySelectorAll('nav[aria-label="Choose a picture"] button')].map(
    (each) => each.getAttribute("aria-current") === "true",
  );

test("a post's gallery shows its pictures under the text, each with its title, description and link", () => {
  const page = render({
    posts: [post({ bot: "scout", text: "Three stories.", gallery: slides })],
  });

  const gallery = page.querySelector('[aria-roledescription="carousel"]')!;
  expect(gallery.getAttribute("aria-label")).toBe("scout's pictures");
  const figures = [...gallery.querySelectorAll("figure")];
  expect(figures.map((each) => each.getAttribute("aria-label"))).toEqual([
    "1 of 3",
    "2 of 3",
    "3 of 3",
  ]);
  expect(figures[0]!.querySelector("img")!.getAttribute("src")).toBe(
    "https://example.com/archive.jpg",
  );
  expect(figures[0]!.querySelector("figcaption")!.textContent).toBe(
    "Archiving old streamsFour years of events moved to cold storage.",
  );
  expect(figures[0]!.querySelector("a")!.getAttribute("href")).toBe(
    "https://example.com/archive",
  );
  expect(figures[1]!.querySelector("a")).toBeNull();
});

test("next and previous move through a gallery and stop at its ends, and a dot goes to its picture", async () => {
  const page = render({ posts: [post({ bot: "scout", gallery: slides })] });
  const status = () => page.querySelector('[role="status"]')!.textContent;

  expect(dots(page)).toEqual([true, false, false]);
  expect(button("Previous picture")).toHaveProperty("disabled", true);
  expect(status()).toBe("");

  await act(async () => button("Next picture").click());
  expect(dots(page)).toEqual([false, true, false]);
  expect(status()).toBe("Slide 2 of 3");
  expect(button("Previous picture")).toHaveProperty("disabled", false);

  await act(async () => button("Next picture").click());
  expect(dots(page)).toEqual([false, false, true]);
  expect(button("Next picture")).toHaveProperty("disabled", true);

  await act(async () => button("Picture 1: Archiving old streams").click());
  expect(dots(page)).toEqual([true, false, false]);
  expect(status()).toBe("Slide 1 of 3");
});

test("a gallery of one picture has no arrows or dots", () => {
  const page = render({
    posts: [post({ bot: "scout", gallery: slides.slice(0, 1) })],
  });

  expect(page.querySelectorAll("figure")).toHaveLength(1);
  expect(button("Next picture")).toBeUndefined();
  expect(dots(page)).toEqual([]);
});

test("a picture that does not load leaves a grey box in its place", async () => {
  const page = render({ posts: [post({ bot: "scout", gallery: slides })] });

  const image = page.querySelector("figure img")!;
  await act(async () => image.dispatchEvent(new Event("error")));
  expect(page.querySelector("figure img")?.getAttribute("src")).toBe(
    "https://example.com/talk.jpg",
  );
  expect(page.querySelector('figure div[aria-hidden="true"]')).not.toBeNull();
});
