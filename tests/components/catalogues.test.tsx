import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { chatProjection } from "stelisjs";
import { ShowChat, type PendingCommand } from "stelisjs/events";
import type { Chats } from "stelisjs/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Catalogue } from "../../apps/catalogue/schema.ts";
import { Catalogues } from "../../ui/botbook/Catalogues.tsx";
import type {
  CataloguePage,
  Entries,
} from "../../ui/botbook/catalogueStore.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({
  page: { changes: {}, entries: {} } as CataloguePage,
  chats: {} as Chats,
}));
const sent = vi.hoisted(() => [] as PendingCommand[]);
const loads = vi.hoisted(() => [] as { catalogue: string }[]);

vi.mock("../../ui/botbook/catalogueStore.ts", () => ({
  useCatalogues: <Selected,>(select: (page: CataloguePage) => Selected) =>
    select(state.page),
  useCatalogueCommands: () => ({
    LoadEntries: (payload: { catalogue: string }) => void loads.push(payload),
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
  history.replaceState(null, "", "/catalogues");
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  sent.length = 0;
  loads.length = 0;
  vi.useRealTimers();
  document.body.innerHTML = "";
});

function render(page: Partial<CataloguePage>, open?: string) {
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
  act(() => root!.render(<Catalogues open={open} />));
  return container;
}

const instance = (id: string, name: string): Chats["instances"][string] => ({
  id,
  name,
  avatar: id === "scout" ? "curious-lion" : "happy-octagon",
  template: "claude",
  config: {},
  plugins: ["catalogue"],
  version: 1,
});

const companies: Catalogue = {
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

const news: Catalogue = {
  name: "news",
  description: "Articles on event sourcing.",
  key: "url",
  fields: [{ name: "url", type: "text" }],
};

const at = (hours: number, minutes: number) =>
  new Date(2026, 11, 7, hours, minutes).toISOString();

const entries = (fields: Partial<Entries>): Entries => ({
  catalogue: "companies",
  rows: [],
  count: 0,
  truncated: false,
  ...fields,
});

const texts = (elements: Iterable<Element>) =>
  [...elements].map((element) => element.textContent);

test("with no catalogue, the page says a bot with catalogue ticked makes them", async () => {
  const page = render({ catalogues: {} });

  expect(page.querySelector("h1")?.textContent).toBe("No catalogues yet");
  expect(page.textContent).toContain(
    "A bot with catalogue ticked in its form makes a catalogue when it needs to keep a list, such as companies",
  );
  await act(async () => page.querySelector("button")!.click());
  expect(sent).toEqual([ShowChat.create({ screen: "chat" })]);
});

test("the page shows nothing until it has the catalogues", () => {
  const page = render({});

  expect(page.innerHTML).toBe("");
});

test("the list shows each catalogue's name and description, and opens one", async () => {
  const page = render({ catalogues: { news, companies } });

  const links = [...page.querySelectorAll('nav[aria-label="Catalogues"] a')];
  expect(texts(links)).toEqual([
    "companiesCompanies behind the job ads we follow.",
    "newsArticles on event sourcing.",
  ]);
  expect(page.textContent).toContain("Choose a catalogue to see its entries.");
  expect(loads).toEqual([]);

  await act(async () => (links[1] as HTMLElement).click());
  expect(location.pathname).toBe("/catalogues/news");
});

test("a catalogue shows its key, its number of entries and a table of entries from two bots", () => {
  const page = render(
    {
      catalogues: { companies, news },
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

  expect(loads).toEqual([{ catalogue: "companies" }]);
  expect(
    page.querySelector('a[aria-current="page"]')?.getAttribute("href"),
  ).toBe("/catalogues/companies");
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

test("a catalogue with more entries than the table shows says so under it", () => {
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
      catalogues: { companies },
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

test("a catalogue reads its entries again when they change, at most once a second", async () => {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  render({ catalogues: { companies } }, "companies");
  expect(loads).toHaveLength(1);

  const change = (count: number) =>
    act(() => {
      state.page = { ...state.page, changes: { companies: count } };
      root!.render(<Catalogues open="companies" />);
    });
  change(1);
  change(2);
  expect(loads).toHaveLength(1);

  await act(async () => vi.advanceTimersByTime(1000));
  expect(loads).toHaveLength(2);
});
