import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { chatProjection } from "stelisjs";
import { ShowChat, type PendingCommand } from "stelisjs/events";
import type { Chats } from "stelisjs/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Table } from "../../apps/database/schema.ts";
import { Databases } from "../../ui/botbook/Databases.tsx";
import type {
  DatabasePage,
  Entries,
} from "../../ui/botbook/databaseStore.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({
  page: { changes: {}, entries: {} } as DatabasePage,
  chats: {} as Chats,
}));
const sent = vi.hoisted(() => [] as PendingCommand[]);
const loads = vi.hoisted(() => [] as { table: string }[]);

vi.mock("../../ui/botbook/databaseStore.ts", () => ({
  useDatabase: <Selected,>(select: (page: DatabasePage) => Selected) =>
    select(state.page),
  useDatabaseCommands: () => ({
    LoadEntries: (payload: { table: string }) => void loads.push(payload),
  }),
}));

vi.mock("../../ui/botbook/store.ts", async () => {
  const { ShowChat } = await import("stelisjs/events");
  return {
    useCommands: () => ({
      OpenChat: () => void sent.push(ShowChat.create({ screen: "chat" })),
    }),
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
  history.replaceState(null, "", "/databases");
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  sent.length = 0;
  loads.length = 0;
  vi.useRealTimers();
  document.body.innerHTML = "";
});

function render(page: Partial<DatabasePage>, open?: string) {
  state.page = { changes: {}, entries: {}, ...page };
  state.chats = {
    ...chatProjection.initial(),
    instances: {
      scout: instance("scout", "Scout"),
      hunter: instance("hunter", "Hunter"),
    },
  };
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root!.render(<Databases open={open} />));
  return container;
}

const instance = (id: string, name: string): Chats["instances"][string] => ({
  id,
  name,
  avatar: id === "scout" ? "curious-lion" : "happy-octagon",
  template: "claude",
  config: {},
  plugins: ["database"],
  version: 1,
});

const companies: Table = {
  name: "companies",
  description: "Companies behind the job ads we follow.",
  key: "id",
  fields: [
    { name: "id", type: "text" },
    { name: "name", type: "text" },
    { name: "employees", type: "number" },
    { name: "applied", type: "boolean", description: "We sent a CV." },
  ],
};

const news: Table = {
  name: "news",
  description: "Articles on event sourcing.",
  key: "url",
  fields: [{ name: "url", type: "text" }],
};

const at = (hours: number, minutes: number) =>
  new Date(2026, 11, 7, hours, minutes).toISOString();

const entries = (fields: Partial<Entries>): Entries => ({
  table: "companies",
  rows: [],
  count: 0,
  truncated: false,
  ...fields,
});

const texts = (elements: Iterable<Element>) =>
  [...elements].map((element) => element.textContent);

test("with no tables, the page says a bot with database ticked makes them", async () => {
  const page = render({ tables: {} });

  expect(page.querySelector("h1")?.textContent).toBe("No tables yet");
  expect(page.textContent).toContain(
    "A bot with database ticked in its form makes a table when it needs to keep a list. Every bot with database ticked reads and fills the same tables.",
  );
  await act(async () => page.querySelector("button")!.click());
  expect(sent).toEqual([ShowChat.create({ screen: "chat" })]);
});

test("the page shows nothing until it has the tables", () => {
  const page = render({});

  expect(page.innerHTML).toBe("");
});

test("the list shows each table's name and description, and opens one", async () => {
  const page = render({ tables: { news, companies } });

  const links = [...page.querySelectorAll('nav[aria-label="Tables"] a')];
  expect(texts(links)).toEqual([
    "companiesCompanies behind the job ads we follow.",
    "newsArticles on event sourcing.",
  ]);
  expect(page.textContent).toContain("Choose a table to see its entries.");
  expect(loads).toEqual([]);

  await act(async () => (links[1] as HTMLElement).click());
  expect(location.pathname).toBe("/databases/news");
});

test("a table shows its key, its number of entries and its entries from two bots", () => {
  const page = render(
    {
      tables: { companies, news },
      entries: {
        companies: entries({
          count: 2,
          rows: [
            {
              id: "globex",
              name: "Globex",
              employees: 1200,
              applied: 1,
              saved_by: "hunter",
              saved_at: at(7, 3),
            },
            {
              id: "acme",
              name: "Acme",
              employees: null,
              applied: null,
              saved_by: "scout",
              saved_at: at(7, 2),
            },
          ],
        }),
      },
    },
    "companies",
  );

  expect(loads).toEqual([{ table: "companies" }]);
  expect(
    page.querySelector('a[aria-current="page"]')?.getAttribute("href"),
  ).toBe("/databases/companies");
  expect(page.querySelector("h1")?.textContent).toBe("companies");
  expect(page.querySelector("main header")?.textContent).toContain(
    "Key: id · 2 entries",
  );
  expect(texts(page.querySelectorAll("th"))).toEqual([
    "id",
    "name",
    "employees",
    "applied",
    "by",
    "saved",
  ]);
  const rows = [...page.querySelectorAll("tbody tr")];
  expect(rows.map((row) => texts(row.querySelectorAll("td")))).toEqual([
    ["globex", "Globex", "1200", "", "Hunter", "07:03"],
    ["acme", "Acme", "", "", "Scout", "07:02"],
  ]);
  expect(
    rows.map((row) => row.querySelector('[aria-label="yes"]') !== null),
  ).toEqual([true, false]);
  expect(
    rows.map((row) => row.querySelector("td:nth-child(5) svg")),
  ).toEqual([expect.any(SVGElement), expect.any(SVGElement)]);
  expect(page.textContent).not.toContain("Showing the newest");
});

test("a table with more entries than the page shows says so under them", () => {
  const rows = Array.from({ length: 200 }, (_, index) => ({
    id: `company-${index}`,
    name: `Company ${index}`,
    employees: null,
    applied: null,
    saved_by: "scout",
    saved_at: at(7, 2),
  }));
  const page = render(
    {
      tables: { companies },
      entries: {
        companies: entries({ count: 342, rows, truncated: true }),
      },
    },
    "companies",
  );

  expect(page.querySelectorAll("tbody tr")).toHaveLength(200);
  expect(page.querySelector("main header")?.textContent).toContain(
    "342 entries",
  );
  expect(page.textContent).toContain("Showing the newest 200 of 342 entries.");
});

test("a table reads its entries again when they change, at most once a second", async () => {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  render({ tables: { companies } }, "companies");
  expect(loads).toHaveLength(1);

  const change = (count: number) =>
    act(() => {
      state.page = { ...state.page, changes: { companies: count } };
      root!.render(<Databases open="companies" />);
    });
  change(1);
  change(2);
  expect(loads).toHaveLength(1);

  await act(async () => vi.advanceTimersByTime(1000));
  expect(loads).toHaveLength(2);
});
