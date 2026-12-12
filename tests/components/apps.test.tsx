import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { PendingCommand } from "stelisjs/events";
import { afterEach, expect, test, vi } from "vitest";
import { HideAppFromRail, ShowAppInRail } from "../../commands/commands.ts";
import { AppsPage } from "../../ui/botbook/AppsPage.tsx";
import type { RailPage } from "../../ui/botbook/railStore.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({
  /** What `stelis.ListPlugins` answers, or the error it throws. */
  plugins: [] as unknown[] | Error,
}));
const stores = vi.hoisted(() => [] as { reset(): void }[]);
const rail = vi.hoisted(() => ({ page: { hidden: [] } as RailPage }));
const sent = vi.hoisted(() => [] as PendingCommand[]);

vi.mock("../../ui/botbook/railStore.ts", async () => {
  const { HideAppFromRail, ShowAppInRail } = await import(
    "../../commands/commands.ts"
  );
  return {
    useRail: <Selected,>(select: (rail: RailPage) => Selected) =>
      select(rail.page),
    useRailCommands: () => ({
      HideAppFromRail: (payload: { app: string }) =>
        void sent.push(HideAppFromRail.create(payload)),
      ShowAppInRail: (payload: { app: string }) =>
        void sent.push(ShowAppInRail.create(payload)),
    }),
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
    useProfile: store.useStore,
    useProfileCommands: store.useCommands,
  };
});

let root: Root | undefined;

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  state.plugins = [];
  rail.page = { hidden: [] };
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

const database = {
  name: "database",
  description: "Tables that bots share and fill",
  tools: ["ListTables"],
};

const weather = { name: "weather", tools: ["Forecast"] };

test("the page lists each app as enabled, by the name the rail gives it, with what it is for", async () => {
  const page = await render([database, weather]);

  expect(page.querySelector("h1")?.textContent).toBe("Apps");
  const apps = [...page.querySelectorAll("article")];
  expect(apps.map((app) => app.querySelector("h2")?.textContent)).toEqual([
    "Databases",
    "weather",
  ]);
  expect(apps.map((app) => app.querySelector("p")?.textContent)).toEqual([
    "Tables that bots share and fill",
    undefined,
  ]);
  expect(
    apps.map(
      (app) => app.querySelector('[data-slot="badge"]')?.textContent,
    ),
  ).toEqual(["Enabled", "Enabled"]);
  expect(
    apps.map((app) =>
      (app.querySelector('[aria-hidden="true"]') as HTMLElement).style
        .backgroundColor,
    ),
  ).toEqual(["#8554fd", "#a3a3a3"]);
});

const switches = (page: HTMLElement) =>
  [...page.querySelectorAll<HTMLElement>('[role="switch"]')];

test("an app with a page has a switch for the sidebar, on while the rail shows the app, and its name opens the page", async () => {
  rail.page = { hidden: ["news"] };
  const news = { name: "news", tools: ["PublishArticles"] };
  const page = await render([database, news, weather]);

  expect(
    switches(page).map((each) => [
      each.getAttribute("aria-label"),
      each.getAttribute("aria-checked"),
    ]),
  ).toEqual([
    ["Show Databases in sidebar", "true"],
    ["Show News in sidebar", "false"],
  ]);

  await act(async () => switches(page)[0]!.click());
  await act(async () => switches(page)[1]!.click());
  expect(sent).toEqual([
    HideAppFromRail.create({ app: "database" }),
    ShowAppInRail.create({ app: "news" }),
  ]);

  await act(async () =>
    [...page.querySelectorAll("a")]
      .find((each) => each.textContent === "News")!
      .click(),
  );
  expect(location.pathname).toBe("/news");
});

test("the page shows why the sidebar was not changed", async () => {
  rail.page = { hidden: [], refused: "The server is not running." };
  const page = await render([database]);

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
