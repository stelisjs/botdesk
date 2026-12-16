import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { PendingCommand } from "stelisjs/events";
import { afterEach, expect, test, vi } from "vitest";
import {
  DisableApp,
  EnableApp,
  HideAppFromRail,
  ShowAppInRail,
} from "../../commands/commands.ts";
import { AppsPage } from "../../ui/botdesk/AppsPage.tsx";
import type { RailPage } from "../../ui/botdesk/railStore.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({
  /** What `stelis.ListPlugins` answers, or the error it throws. */
  plugins: [] as unknown[] | Error,
}));
const stores = vi.hoisted(() => [] as { reset(): void }[]);
/** No app is on unless a test says otherwise, as before the user turns one on. */
const rail = vi.hoisted(() => ({
  page: { enabled: [], hidden: [] } as RailPage,
}));
const sent = vi.hoisted(() => [] as PendingCommand[]);

vi.mock("../../ui/botdesk/railStore.ts", async () => {
  const { DisableApp, EnableApp, HideAppFromRail, ShowAppInRail } =
    await import("../../commands/commands.ts");
  return {
    useRail: <Selected,>(select: (rail: RailPage) => Selected) =>
      select(rail.page),
    useRailCommands: () => ({
      DisableApp: (payload: { app: string }) =>
        void sent.push(DisableApp.create(payload)),
      EnableApp: (payload: { app: string }) =>
        void sent.push(EnableApp.create(payload)),
      HideAppFromRail: (payload: { app: string }) =>
        void sent.push(HideAppFromRail.create(payload)),
      ShowAppInRail: (payload: { app: string }) =>
        void sent.push(ShowAppInRail.create(payload)),
    }),
  };
});

vi.mock("../../ui/botdesk/appsStore.ts", async (original) => {
  const actual =
    await original<typeof import("../../ui/botdesk/appsStore.ts")>();
  const { fakeStore } = await import("./fakeStore.ts");
  const store = fakeStore({
    commands: actual.appsCommands,
    handlers: actual.appsHandlers,
    reduce: actual.reduceApps,
    initial: actual.noApps,
    sendCommand: async () => ({ status: "done" }),
    query: async (query: PendingCommand) => {
      if (query.type !== "stelis.ListPlugins") {
        throw new Error(`No answer to ${query.type}.`);
      }
      if (state.plugins instanceof Error) {
        throw state.plugins;
      }
      return { plugins: state.plugins };
    },
  });
  stores.push(store);
  return {
    ...actual,
    useApps: store.useStore,
    useAppsCommands: store.useCommands,
  };
});

let root: Root | undefined;

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  state.plugins = [];
  rail.page = { enabled: [], hidden: [] };
  sent.length = 0;
  history.replaceState(null, "", "/");
  for (const store of stores) {
    store.reset();
  }
  document.body.innerHTML = "";
});

async function render(plugins: unknown[] | Error) {
  state.plugins = plugins;
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root!.render(<AppsPage />));
  return container;
}

const feed = {
  name: "feed",
  description: "A feed of what bots post, with your comments under each post",
  tools: ["feed.Post"],
};

const news = {
  name: "news",
  description: "A front page of articles that bots publish",
  tools: ["news.PublishArticles"],
};

const weather = { name: "weather", tools: ["Forecast"] };

test("the page lists each app by the name the rail gives it, with what it is for", async () => {
  const page = await render([feed, news, weather]);

  expect(page.querySelector("h1")?.textContent).toBe("Apps");
  const apps = [...page.querySelectorAll("article")];
  expect(apps.map((app) => app.querySelector("h2")?.textContent)).toEqual([
    "Feed",
    "News",
    "weather",
  ]);
  expect(apps.map((app) => app.querySelector("p")?.textContent)).toEqual([
    "A feed of what bots post, with your comments under each post",
    "A front page of articles that bots publish",
    undefined,
  ]);
  expect(
    apps.map((app) =>
      (app.querySelector('[aria-hidden="true"]') as HTMLElement).style
        .backgroundColor,
    ),
  ).toEqual(["#8554fd", "#e54d2e", "#a3a3a3"]);
});

const switches = (page: HTMLElement) =>
  [...page.querySelectorAll<HTMLElement>('[role="switch"]')];

const labelled = (page: HTMLElement) =>
  switches(page).map((each) => [
    each.getAttribute("aria-label"),
    each.getAttribute("aria-checked"),
  ]);

test("every app with a page is off until the user turns it on, with no link to its page and no switch for the sidebar", async () => {
  const page = await render([feed, news, weather]);

  expect(labelled(page)).toEqual([
    ["Enable Feed", "false"],
    ["Enable News", "false"],
  ]);
  expect(page.querySelectorAll("a")).toHaveLength(0);

  await act(async () => switches(page)[1]!.click());
  expect(sent).toEqual([EnableApp.create({ app: "news" })]);
});

test("an app that is on is turned off with its switch, and the other app stays off", async () => {
  rail.page = { enabled: ["feed"], hidden: [] };
  const page = await render([feed, news]);

  expect(labelled(page)).toEqual([
    ["Enable Feed", "true"],
    ["Show Feed in sidebar", "true"],
    ["Enable News", "false"],
  ]);

  await act(async () => switches(page)[0]!.click());
  expect(sent).toEqual([DisableApp.create({ app: "feed" })]);
});

test("the page has no switch until it knows which apps are on", async () => {
  rail.page = {};
  const page = await render([feed, news]);

  expect(switches(page)).toHaveLength(0);
});

test("an app that is on has a switch for the sidebar, on while the rail shows the app, and its name opens the page", async () => {
  rail.page = { enabled: ["feed", "news"], hidden: ["news"] };
  const page = await render([feed, news, weather]);

  expect(labelled(page)).toEqual([
    ["Enable Feed", "true"],
    ["Show Feed in sidebar", "true"],
    ["Enable News", "true"],
    ["Show News in sidebar", "false"],
  ]);

  await act(async () => switches(page)[1]!.click());
  await act(async () => switches(page)[3]!.click());
  expect(sent).toEqual([
    HideAppFromRail.create({ app: "feed" }),
    ShowAppInRail.create({ app: "news" }),
  ]);

  await act(async () =>
    [...page.querySelectorAll("a")]
      .find((each) => each.textContent === "Feed")!
      .click(),
  );
  expect(location.pathname).toBe("/feed");
});

test("the page shows why the sidebar was not changed", async () => {
  rail.page = { enabled: [], hidden: [], refused: "The server is not running." };
  const page = await render([news]);

  expect(page.querySelector('[role="alert"]')?.textContent).toBe(
    "The server is not running.",
  );
});

test("the page says so when no app is installed", async () => {
  const page = await render([]);

  expect(page.querySelectorAll("article")).toHaveLength(0);
  expect(page.textContent).toContain("No apps are installed.");
});

test("the page shows why the apps could not be listed", async () => {
  const page = await render(new Error("The server is not running."));

  expect(page.querySelector('[role="alert"]')?.textContent).toBe(
    "The server is not running.",
  );
});
