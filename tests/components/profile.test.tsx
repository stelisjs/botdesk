import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { chatProjection } from "stelisjs";
import {
  OpenChannel,
  OpenChatWindow,
  UpdateBot,
  type CommandOutcome,
  type PendingCommand,
} from "stelisjs/events";
import type { Chats } from "stelisjs/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { BotFile } from "../../bots/folders.ts";
import { MakeBotFolder } from "../../commands/commands.ts";
import type { Feed, Post } from "../../projections/feed.ts";
import type { Desktop } from "../../ui/botbook/desktop.ts";
import { Profile } from "../../ui/botbook/Profile.tsx";
import type { BotTab } from "../../ui/botbook/route.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({
  feed: { posts: [] } as Feed,
  chats: {} as Chats,
  /** The answer to each query and command, by its type. */
  answers: {} as Record<string, (payload: never) => unknown>,
  outcomes: {} as Record<string, Partial<CommandOutcome>>,
}));
const sent = vi.hoisted(() => [] as PendingCommand[]);
const asked = vi.hoisted(() => [] as PendingCommand[]);
const stores = vi.hoisted(() => [] as { reset(): void }[]);

const server = vi.hoisted(() => ({
  sendCommand: async (command: PendingCommand) => {
    sent.push(command);
    return state.outcomes[command.type] ?? { status: "done" };
  },
  query: async (query: PendingCommand) => {
    asked.push(query);
    const answer = state.answers[query.type];
    if (answer === undefined) {
      throw new Error(`No answer to ${query.type}.`);
    }
    return answer(query.payload as never);
  },
}));

vi.mock("../../ui/botbook/store.ts", () => ({
  useStore: <Selected,>(select: (feed: Feed) => Selected) => select(state.feed),
  useCommands: () => ({ OpenConversation: () => {} }),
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
    ...server,
  });
  stores.push(store);
  return {
    ...actual,
    useProfile: store.useStore,
    useProfileCommands: store.useCommands,
  };
});

vi.mock("../../ui/botbook/databaseStore.ts", async (original) => {
  const actual =
    await original<typeof import("../../ui/botbook/databaseStore.ts")>();
  const { fakeStore } = await import("./fakeStore.ts");
  const store = fakeStore({
    commands: { LoadEntries: actual.LoadEntries, LoadBotTables: actual.LoadBotTables },
    handlers: [actual.loadEntries, actual.loadBotTables],
    reduce: actual.reduceDatabasePage,
    initial: () => ({ tables: {}, changes: {}, entries: {} }),
    ...server,
  });
  stores.push(store);
  return {
    ...actual,
    useDatabase: store.useStore,
    useDatabaseCommands: store.useCommands,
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
  root = undefined;
  sent.length = 0;
  asked.length = 0;
  state.answers = {};
  state.outcomes = {};
  for (const store of stores) {
    store.reset();
  }
  delete (window as { botbook?: Desktop }).botbook;
  vi.useRealTimers();
  history.replaceState(null, "", "/");
  document.body.innerHTML = "";
});

type Instance = Chats["instances"][string];

const scout: Instance = {
  id: "scout",
  name: "Scout",
  avatar: "curious-lion",
  template: "claude",
  config: { model: "sonnet", effort: "medium" },
  prompt: "Research the companies behind job ads.",
  plugins: ["database"],
  folder: "/Users/me/bots/scout",
  version: 3,
  triggers: [],
};

const hunter: Instance = {
  id: "hunter",
  name: "Hunter",
  template: "claude",
  config: { model: "opus" },
  plugins: [],
  version: 1,
  triggers: [],
};

const FOLDER = "/Users/me/bots/scout";

const chats: Partial<Chats> = {
  bots: ["scout", "hunter"],
  instances: { scout, hunter },
  direct: { scout: "dm-scout" },
};

async function render(
  bot: string,
  tab: BotTab = "posts",
  posts: Post[] = [],
  changed: Partial<Chats> = {},
) {
  state.feed = { posts };
  state.chats = { ...chatProjection.initial(), ...chats, ...changed };
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root!.render(<Profile bot={bot} tab={tab} />));
  return container;
}

const button = (name: string) =>
  [...document.querySelectorAll("button")].find(
    (each) =>
      each.textContent?.trim() === name ||
      each.getAttribute("aria-label") === name,
  )!;

const texts = (elements: Iterable<Element>) =>
  [...elements].map((element) => element.textContent);

const post = (bot: string, text: string): Post => ({
  bot,
  text,
  channelId: `dm-${bot}`,
  messageId: `m-${text}`,
  postedAt: new Date(2026, 11, 7, 7, 2).toISOString(),
});

test("a profile's header shows the bot's face, name, model and effort, with Message and the tabs", async () => {
  const page = await render("scout");

  const header = page.querySelector('header[aria-label="Scout"]')!;
  expect(header.querySelector("svg")).not.toBeNull();
  expect(header.querySelector("h1")?.textContent).toBe("Scout");
  expect(header.textContent).toContain("sonnet · medium");
  const tabs = [...header.querySelectorAll("nav a")];
  expect(texts(tabs)).toEqual(["Posts", "Apps", "Files"]);
  expect(tabs.map((tab) => tab.getAttribute("href"))).toEqual([
    "/bots/scout",
    "/bots/scout/apps",
    "/bots/scout/files",
  ]);
  expect(
    tabs.map((tab) => tab.getAttribute("aria-current") ?? undefined),
  ).toEqual(["page", undefined, undefined]);

  expect(button("Edit")).toBeUndefined();
  await act(async () => button("Message").click());
  expect(sent).toEqual([OpenChatWindow.create({ channel: "dm-scout" })]);
});

test("About, beside the tab, shows the bot's instructions, model, effort, apps and folder", async () => {
  const page = await render("scout");

  const about = page.querySelector('section[aria-label="About"]')!;
  expect(about.querySelector("p")?.textContent).toBe(
    "Research the companies behind job ads.",
  );
  expect(texts(about.querySelectorAll("dt"))).toEqual([
    "Model",
    "Effort",
    "Apps",
    "Folder",
  ]);
  expect(texts(about.querySelectorAll("dd"))).toEqual([
    "sonnet",
    "medium",
    "database",
    FOLDER,
  ]);
});

test("Message opens a direct message first for a bot without one", async () => {
  state.outcomes[OpenChannel.name] = {
    status: "done",
    result: { channelId: "dm-hunter" },
  };
  await render("hunter");

  await act(async () => button("Message").click());
  expect(sent).toEqual([
    OpenChannel.create({ bot: "hunter" }),
    OpenChatWindow.create({ channel: "dm-hunter" }),
  ]);
});

test("the Posts tab shows the posts of that bot only, newest first", async () => {
  const page = await render("scout", "posts", [
    post("scout", "Second"),
    post("hunter", "Hunter's"),
    post("scout", "First"),
  ]);

  expect(texts(page.querySelectorAll("article p"))).toEqual([
    "Second",
    "First",
  ]);
});

test("the Posts tab of a bot that has not posted says so", async () => {
  const page = await render("hunter");

  expect(page.textContent).toContain("Hunter has not posted yet.");
});

test("a bot id that no bot has shows there is no bot here, with a link to the list", async () => {
  const page = await render("nobody");

  expect(page.textContent).toContain("There is no bot here");
  expect(page.querySelector("a")?.getAttribute("href")).toBe("/bots");
});

const plugins = {
  plugins: [
    {
      name: "database",
      description: "Lists that bots share and fill",
      tools: ["database.Query"],
    },
    { name: "weather", description: "Forecasts", tools: ["weather.Today"] },
    { name: "discord", description: "Talks on Discord", tools: [] },
  ],
};

test("the Apps tab lists the apps with tools, each on when the bot uses it, and a switch saves the bot with the new list", async () => {
  state.answers["stelis.ListPlugins"] = () => plugins;
  state.answers["database.Query"] = () => ({ rows: [], truncated: false });
  const page = await render("scout", "apps");

  const apps = [...page.querySelectorAll("article")];
  expect(apps.map((app) => app.querySelector("h2")?.textContent)).toEqual([
    "database",
    "weather",
  ]);
  expect(apps[0]!.textContent).toContain("Lists that bots share and fill");
  expect(
    apps.map((app) =>
      (app.querySelector('[aria-hidden="true"]') as HTMLElement).style
        .backgroundColor,
    ),
  ).toEqual(["#8554fd", "#a3a3a3"]);
  const switches = apps.map(
    (app) => app.querySelector('[role="switch"]') as HTMLElement,
  );
  expect(switches.map((each) => each.getAttribute("aria-checked"))).toEqual([
    "true",
    "false",
  ]);

  await act(async () => switches[1]!.click());
  await act(async () => switches[0]!.click());
  const saved = {
    id: "scout",
    name: "Scout",
    template: "claude",
    config: { model: "sonnet", effort: "medium" },
    prompt: "Research the companies behind job ads.",
    avatar: "curious-lion",
    folder: "/Users/me/bots/scout",
    version: 3,
  } as const;
  expect(sent).toEqual([
    UpdateBot.create({
      ...saved,
      plugins: ["database", "weather"],
    }),
    UpdateBot.create({ ...saved, plugins: [] }),
  ]);
});

test("the Apps tab shows a refused switch under the list, and the switch stays as it was", async () => {
  state.answers["stelis.ListPlugins"] = () => plugins;
  state.answers["database.Query"] = () => ({ rows: [], truncated: false });
  state.outcomes[UpdateBot.name] = {
    status: "rejected",
    reason: "Bot scout changed since version 3.",
  };
  const page = await render("scout", "apps");

  const weather = page.querySelector('[aria-label="Scout uses weather"]')!;
  await act(async () => (weather as HTMLElement).click());
  expect(page.querySelector('[role="alert"]')?.textContent).toBe(
    "Bot scout changed since version 3.",
  );
  expect(weather.getAttribute("aria-checked")).toBe("false");
});

test("under the database app, a line for each table the bot made or saved in", async () => {
  state.answers["stelis.ListPlugins"] = () => plugins;
  state.answers["database.Query"] = () => ({
    rows: [
      { name: "companies", made: 1, saved: 42 },
      { name: "news", made: 0, saved: 3 },
    ],
    truncated: false,
  });
  const page = await render("scout", "apps");

  const lines = page.querySelectorAll('ul[aria-label="Scout\'s tables"] li');
  expect(texts(lines)).toEqual([
    "companiesmade by Scout · 42 saved",
    "news3 saved",
  ]);
  expect(
    [...page.querySelectorAll('ul[aria-label="Scout\'s tables"] a')].map(
      (link) => link.getAttribute("href"),
    ),
  ).toEqual(["/databases/companies", "/databases/news"]);
  const queries = asked.filter((each) => each.type === "database.Query");
  expect(queries).toHaveLength(1);
  expect(queries[0]!.payload).toEqual({
    sql: expect.stringMatching(/from tables[\s\S]*'scout'/),
  });
  expect(page.querySelectorAll("article")[1]!.querySelector("ul")).toBeNull();
});

test("About lists what starts the bot on its own, and says when a trigger is paused", async () => {
  const triggered: Instance = {
    ...hunter,
    triggers: [
      {
        name: "companies",
        on: { event: "database.EntrySaved", where: { table: "companies" } },
        message: "Add the jobs at each new company to the jobs table.",
        paused: true,
      },
      {
        name: "morning",
        on: { schedule: "0 9 * * 1-5" },
        message: "Post the new jobs to the feed.",
      },
    ],
  };
  const page = await render("hunter", "posts", [], {
    instances: { scout, hunter: triggered },
  });

  const lines = page.querySelectorAll('section[aria-label="Triggers"] li');
  expect(texts(lines)).toEqual([
    "database.EntrySaved (table: companies) · pausedAdd the jobs at each new company to the jobs table.",
    "0 9 * * 1-5Post the new jobs to the feed.",
  ]);

  act(() => root!.unmount());
  const plain = await render("scout");
  expect(plain.querySelector('section[aria-label="Triggers"]')).toBeNull();
});

const entry = (name: string, folder = false): BotFile => ({
  name,
  folder,
  size: folder ? 96 : 1234,
  modified: new Date(2026, 11, 7, 9, 15).toISOString(),
});

test("the Files tab lists the bot's folder, opens a folder in place and shows a file in Finder", async () => {
  const showInFolder = vi.fn(async (_path: string) => {});
  Object.assign(window, {
    botbook: { pickFolder: async () => undefined, showInFolder },
  });
  state.answers["ListBotFiles"] = ({ path }: { path?: string }) => ({
    folder: FOLDER,
    entries:
      path === "sources"
        ? [entry("acme.html")]
        : [entry("sources", true), entry("report.md")],
  });
  const page = await render("scout", "files");

  const files = page.querySelector('section[aria-label="Files"]')!;
  expect(files.querySelector("code")?.textContent).toBe(FOLDER);
  expect(texts(files.querySelectorAll("li"))).toEqual([
    "sources09:15",
    "report.md1.2 KB09:15",
  ]);

  await act(async () => button("sources").click());
  expect(files.querySelector("code")?.textContent).toBe(`${FOLDER}/sources`);
  expect(texts(files.querySelectorAll("li"))).toEqual([
    "..",
    "acme.html1.2 KB09:15",
  ]);

  await act(async () => button("acme.html").click());
  expect(showInFolder).toHaveBeenCalledWith(`${FOLDER}/sources/acme.html`);

  await act(async () => button("Refresh").click());
  await act(async () => button("..").click());
  expect(asked.map((each) => each.payload)).toEqual([
    { bot: "scout" },
    { bot: "scout", path: "sources" },
    { bot: "scout", path: "sources" },
    { bot: "scout" },
  ]);
});

test("in a browser, the Files tab shows a file's name as plain text", async () => {
  state.answers["ListBotFiles"] = () => ({
    folder: FOLDER,
    entries: [entry("report.md")],
  });
  const page = await render("scout", "files");

  expect(page.textContent).toContain("report.md");
  expect(button("report.md")).toBeUndefined();
});

test("the Files tab of an empty folder says the bot's files show up there", async () => {
  state.answers["ListBotFiles"] = () => ({ folder: FOLDER, entries: [] });
  const page = await render("scout", "files");

  expect(page.textContent).toContain("The files Scout writes show up here.");
});

test("the Files tab of a bot with no folder offers to make one", async () => {
  const page = await render("hunter", "files");

  expect(page.textContent).toContain("Hunter has no folder of its own.");
  expect(asked).toEqual([]);
  await act(async () => button("Make folder").click());
  expect(sent).toEqual([
    MakeBotFolder.create({ bot: "hunter", name: "Hunter" }),
  ]);
});
