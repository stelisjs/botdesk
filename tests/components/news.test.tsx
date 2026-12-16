import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { chatProjection } from "stelisjs";
import type { Chats } from "stelisjs/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Edition, Followed } from "../../apps/news/projection.ts";
import type { Article } from "../../apps/news/schema.ts";
import type { Layout } from "../../apps/news/sources.ts";
import { News } from "../../apps/news/ui/News.tsx";
import type { NewsPage } from "../../apps/news/ui/newsStore.ts";
import type { Route } from "../../ui/botdesk/route.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({
  page: {} as NewsPage,
  chats: {} as Chats,
  /** What the page sent, as the command's name and its payload. */
  sent: [] as [string, unknown][],
  /** Where the component's last send of a command stands, by the command's name. */
  status: {} as Record<string, string>,
}));

vi.mock("../../apps/news/ui/newsStore.ts", () => ({
  useNews: <Selected,>(select: (page: NewsPage) => Selected) =>
    select(state.page),
  useNewsCommands: () =>
    new Proxy(
      {},
      {
        get: (_, name: string) =>
          Object.assign(
            (payload: unknown) => void state.sent.push([name, payload]),
            {
              status: state.status[name] ?? "idle",
              isInFlight: state.status[name] === "pending",
            },
          ),
      },
    ),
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
let shown: Extract<Route, { page: "news" }> | undefined;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 7, 16, 30));
  history.replaceState(null, "", "/news");
  localStorage.clear();
  state.sent = [];
  state.status = {};
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  vi.useRealTimers();
  document.body.innerHTML = "";
});

/** Renders the page again, as it does when its store changes. */
const again = () => act(() => root!.render(<News route={shown} />));

function render(
  page: NewsPage,
  {
    chats = {},
    route,
  }: { chats?: Partial<Chats>; route?: Extract<Route, { page: "news" }> } = {},
) {
  state.page = page;
  state.chats = { ...chatProjection.initial(), ...chats };
  shown = route;
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  again();
  return container;
}

const source = (
  name: string,
  layout: Layout = "front-page",
  url = `https://${name.toLowerCase()}.example.com`,
): Followed => ({
  id: name.toLowerCase(),
  name,
  url,
  layout,
  addedAt: new Date(2026, 11, 1).toISOString(),
});

const article = (
  title: string,
  priority: number,
  picture = `https://example.com/${title.toLowerCase()}.jpg`,
  link = `https://example.com/${title.toLowerCase()}`,
): Article => ({
  id: title.toLowerCase(),
  title,
  description: `${title}, at more length.`,
  priority,
  picture,
  link,
});

const edition = (articles: Article[]): Edition => ({
  articles,
  bot: "editor",
  publishedAt: new Date(2026, 11, 7, 7, 5).toISOString(),
});

/** A page that follows one site, the Daily, with these articles published. */
const daily = (articles: Article[], layout: Layout = "front-page"): NewsPage => ({
  sources: [source("Daily", layout)],
  editions: { daily: edition(articles) },
  bots: {},
});

const said = (
  id: string,
  from: "user" | "bot" | "system",
): Chats["chats"][string][number] => ({
  id,
  from,
  text: id,
  ...(from === "bot" ? { authorId: "editor" } : {}),
});

const click = (element: Element | null | undefined) =>
  act(async () => (element as HTMLElement).click());

const buttonNamed = (within: ParentNode, name: string) =>
  [...within.querySelectorAll<HTMLButtonElement>("button")].find(
    (each) => (each.getAttribute("aria-label") ?? each.textContent) === name,
  );

/** What the open menu offers. A menu is drawn outside the page, at the end of the document. */
const menuItems = () => [
  ...document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
];

const pick = (name: string) =>
  click(menuItems().find((each) => each.textContent === name));

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');

/** Writes in a field as a person does, so React hears it. */
const write = (input: HTMLInputElement, text: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

/** The headlines, without the names of the page's parts. */
const titles = (within: ParentNode) =>
  [...within.querySelectorAll("article :is(h2, h3)")].map(
    (each) => each.textContent,
  );

/** The part of the page under the heading `name`. */
const section = (page: HTMLElement, name: string) =>
  [...page.querySelectorAll("section[aria-labelledby]")].find(
    (each) =>
      page.ownerDocument.getElementById(each.getAttribute("aria-labelledby")!)
        ?.textContent === name,
  )!;

/** The dotted boxes that stand where a picture is missing. */
const missingPictures = (page: HTMLElement) =>
  page.querySelectorAll("article div.news-dots");

const sourceLinks = (page: HTMLElement) => [
  ...page.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Sources"] li a'),
];

/** The floating panel of comments, as the channel it shows and the article it names. */
const comments = (page: HTMLElement) =>
  [...page.querySelectorAll(".news-comments [data-comments]")].map((each) => [
    each.getAttribute("data-comments"),
    each.textContent,
  ]);

/** The headlines of the articles marked as commented on. */
const marked = (page: HTMLElement) =>
  titles(page).filter((title) =>
    [...page.querySelectorAll("article[data-commenting]")].some(
      (each) => each.querySelector("h2, h3")?.textContent === title,
    ),
  );

test("the page shows nothing until it has the sources", () => {
  expect(render({}).innerHTML).toBe("");
});

test("before the user follows a site, the page says what the bots do with one and offers to add it", async () => {
  const page = render({ sources: [], editions: {}, bots: {} });

  expect(page.querySelector("main h1")?.textContent).toBe("Follow a site");
  expect(page.querySelector("main")?.textContent).toContain(
    "The News Reader opens each one, and the News Editor publishes its news here",
  );
  expect(dialog()).toBeNull();

  await click(buttonNamed(page.querySelector("main")!, "Add a source"));
  expect(dialog()?.textContent).toContain("Add a source");
});

test("the sources are on the left, each with its site's icon and its site, and the address says which is open", async () => {
  const page = render(
    {
      sources: [
        source("Daily"),
        source("Links", "list", "https://www.links.example.org/top"),
        source("pictures.example.net", "magazine", "https://pictures.example.net"),
      ],
      editions: {},
      bots: {},
    },
    { route: { page: "news", source: "links" } },
  );

  const links = sourceLinks(page);
  expect(
    links.map((each) => [
      each.querySelector("img")?.getAttribute("src"),
      [...each.querySelectorAll("span > span")].map((line) => line.textContent),
      each.getAttribute("href"),
      each.getAttribute("aria-current"),
    ]),
  ).toEqual([
    [
      "https://daily.example.com/favicon.ico",
      ["Daily", "daily.example.com"],
      "/news/sources/daily",
      null,
    ],
    // The icon is at the top of the site, whatever page of it the source is.
    [
      "https://www.links.example.org/favicon.ico",
      ["Links", "links.example.org"],
      "/news/sources/links",
      "page",
    ],
    // A source called by its site says it once.
    [
      "https://pictures.example.net/favicon.ico",
      ["pictures.example.net"],
      "/news/sources/pictures.example.net",
      null,
    ],
  ]);
  expect(page.querySelector("main h1")?.textContent).toBe("Links");

  await click(links[0]);
  expect(location.pathname).toBe("/news/sources/daily");
});

test("a site whose icon does not load gets a globe in its place", () => {
  const page = render({ sources: [source("Daily")], editions: {}, bots: {} });
  const link = sourceLinks(page)[0]!;
  expect(link.querySelector("svg")).toBeNull();

  act(() => {
    link.querySelector("img")!.dispatchEvent(new Event("error"));
  });
  expect(link.querySelector("img")).toBeNull();
  expect(link.querySelector("svg")).not.toBeNull();
  expect(link.textContent).toBe("Dailydaily.example.com");
});

test("the sidebar hides and shows again, and the articles stay", async () => {
  const page = render(daily([article("Lead", 1)]));
  expect(buttonNamed(page, "Show sources")).toBeUndefined();

  await click(buttonNamed(page, "Hide sources"));
  expect(page.querySelector("aside")).toBeNull();
  expect(titles(page)).toEqual(["Lead"]);
  // The focus goes to the button that brings the sidebar back.
  expect(document.activeElement).toBe(buttonNamed(page, "Show sources"));

  await click(buttonNamed(page, "Show sources"));
  expect(sourceLinks(page)).toHaveLength(1);
  expect(buttonNamed(page, "Show sources")).toBeUndefined();
  expect(document.activeElement).toBe(buttonNamed(page, "Hide sources"));
});

test("a sidebar the user hid is still hidden the next time the page opens", async () => {
  const first = render(daily([article("Lead", 1)]));
  await click(buttonNamed(first, "Hide sources"));
  act(() => root?.unmount());

  const page = render(daily([article("Lead", 1)]));
  expect(page.querySelector("aside")).toBeNull();
  expect(buttonNamed(page, "Show sources")).toBeDefined();

  await click(buttonNamed(page, "Show sources"));
  act(() => root?.unmount());
  expect(render(daily([article("Lead", 1)])).querySelector("aside")).not.toBeNull();
});

test("with no source in the address, the first one is open", () => {
  const page = render({
    sources: [source("Daily"), source("Links", "list")],
    editions: {},
    bots: {},
  });

  expect(page.querySelector("main h1")?.textContent).toBe("Daily");
  expect(
    sourceLinks(page).map((each) => each.getAttribute("aria-current")),
  ).toEqual(["page", null]);
});

test("an address that names a source the page no longer follows gives way to the first one", () => {
  history.replaceState(null, "", "/news/sources/gone");
  const page = render(
    { sources: [source("Daily")], editions: {}, bots: {} },
    { route: { page: "news", source: "gone" } },
  );

  expect(page.querySelector("main h1")?.textContent).toBe("Daily");
  expect(location.pathname).toBe("/news");
});

test("a source whose articles are not published yet says who is at work on it", () => {
  const page = render({ sources: [source("Daily")], editions: {}, bots: {} });

  const main = page.querySelector("main")!;
  expect(main.querySelector("header")?.textContent).toContain(
    "Not published yet",
  );
  expect(main.querySelector("h2")?.textContent).toBe("No news from Daily yet");
  expect(main.textContent).toContain(
    "The News Reader opens the site and saves what it shows.",
  );
  expect(main.querySelectorAll("article")).toHaveLength(0);
});

test("the sidebar lists the sources alone: no bots, and no link to the database", () => {
  const page = render({
    sources: [source("Daily")],
    editions: {},
    bots: { reader: "r1", editor: "e1" },
  });

  expect(
    [...page.querySelectorAll("aside a")].map((each) =>
      each.getAttribute("href"),
    ),
  ).toEqual(["/news/sources/daily"]);
  expect(page.querySelector("aside")?.textContent).not.toContain("Bots");
});

test("the front page layout leads with the most important article, three follow as top stories and the rest as more news", () => {
  const page = render(
    daily([
      article("Fifth", 3),
      article("Second", 2),
      article("Lead", 1),
      article("Third", 2),
      article("Fourth", 2),
      article("Sixth", 5),
    ]),
  );

  expect(titles(page)).toEqual([
    "Lead",
    "Second",
    "Third",
    "Fourth",
    "Fifth",
    "Sixth",
  ]);
  expect(page.querySelector("main h2")?.textContent).toBe("Lead");
  expect(
    page.querySelector("main h2")?.closest("article")?.textContent,
  ).toContain("Lead, at more length.");
  expect(titles(section(page, "Top stories"))).toEqual([
    "Second",
    "Third",
    "Fourth",
  ]);
  expect(titles(section(page, "More news"))).toEqual(["Fifth", "Sixth"]);
});

test("one article is the whole front page, without the sections under it", () => {
  const page = render(daily([article("Lead", 4)]));

  expect(titles(page)).toEqual(["Lead"]);
  expect(page.querySelectorAll("main section")).toHaveLength(0);
});

test("the list layout is one numbered column, the most important article first", () => {
  const page = render(
    daily([article("Second", 2), article("Third", 4), article("First", 1)], "list"),
  );

  const rows = [...page.querySelectorAll("main ol > li")];
  expect(
    rows.map((each) => [
      each.querySelector("article > span")?.textContent,
      each.querySelector("h2")?.textContent,
      each.querySelector("img")?.getAttribute("src"),
    ]),
  ).toEqual([
    ["1", "First", "https://example.com/first.jpg"],
    ["2", "Second", "https://example.com/second.jpg"],
    ["3", "Third", "https://example.com/third.jpg"],
  ]);
  expect(rows[1]!.textContent).toContain("Second, at more length.");
  expect(page.querySelectorAll("main section")).toHaveLength(0);
});

/** An article of a section, named by the section's letter and its place in it. */
const inSection = (section: string | undefined, title: string, priority: number) => ({
  ...article(title, priority),
  ...(section === undefined ? {} : { section }),
});

/** The blocks of the second front page: each section's name and its headlines by part. */
const blocks = (page: HTMLElement) =>
  [...page.querySelectorAll("main section[aria-labelledby]")].map((each) => {
    const part = (name: string) =>
      titles(each.querySelector(`[data-part="${name}"]`) ?? new DocumentFragment());
    const all = titles(each);
    const placed = [...part("stories"), ...part("briefs"), ...part("more")];
    return {
      name: each.querySelector("h2")?.textContent,
      lead: all.filter((title) => !placed.includes(title)),
      stories: part("stories"),
      briefs: part("briefs"),
      more: part("more"),
    };
  });

test("the second front page has a block for each section, the section of the most important article first, and what names no section is News", () => {
  const page = render(
    daily(
      [
        inSection("Sport", "Cup final", 2),
        inSection(undefined, "Storm", 3),
        inSection("Politics", "Budget", 1),
        inSection("sport", "Transfer", 4),
        inSection("Politics", "Vote", 2),
      ],
      "front-page-2",
    ),
  );

  expect(blocks(page).map(({ name, lead, stories }) => [name, lead, stories])).toEqual([
    ["Politics", ["Budget"], ["Vote"]],
    // Sport and sport are one section, under the name its first article gives it.
    ["Sport", ["Cup final"], ["Transfer"]],
    ["News", ["Storm"], []],
  ]);
});

test("a section of the second front page places its articles by importance: the lead, a second with three rows, five headlines without pictures, and the rest as cards", () => {
  const names = Array.from({ length: 12 }, (_, index) => `S${index + 1}`);
  const page = render(
    daily(
      names.map((name, index) => inSection("Sport", name, Math.min(5, index + 1))),
      "front-page-2",
    ),
  );

  expect(blocks(page)).toEqual([
    {
      name: "Sport",
      lead: ["S1"],
      stories: ["S2", "S3", "S4", "S5"],
      briefs: ["S6", "S7", "S8", "S9", "S10"],
      more: ["S11", "S12"],
    },
  ]);
  const main = page.querySelector("main")!;
  expect(main.textContent).toContain("In brief");
  expect(main.textContent).toContain("More in Sport");
  // The headlines of the third column stand without pictures and summaries.
  const briefs = main.querySelector('[data-part="briefs"]')!;
  expect(briefs.querySelectorAll("img")).toHaveLength(0);
  expect(briefs.textContent).not.toContain("at more length");
  // Every article keeps its menu and its link to the site.
  expect(main.querySelectorAll("article .news-options")).toHaveLength(12);
  expect(main.querySelectorAll("article footer a")).toHaveLength(12);
  // Only the first picture of the page is fetched ahead of the rest.
  expect(main.querySelectorAll('img[fetchpriority="high"]')).toHaveLength(1);
});

test("a section with one article is its lead alone", () => {
  const page = render(daily([inSection("Sport", "Cup final", 1)], "front-page-2"));

  expect(blocks(page)).toEqual([
    { name: "Sport", lead: ["Cup final"], stories: [], briefs: [], more: [] },
  ]);
  expect(page.querySelector("main")!.textContent).not.toContain("In brief");
});

test("the magazine layout is a grid of pictures over their headlines, the most important article first", () => {
  const page = render(
    daily([article("Second", 2), article("First", 1), article("Third", 3)], "magazine"),
  );

  expect(page.querySelector("main ol")).toBeNull();
  expect(
    [...page.querySelectorAll("main article")].map((each) => [
      each.firstElementChild?.tagName,
      each.querySelector("h2")?.textContent,
    ]),
  ).toEqual([
    ["IMG", "First"],
    ["IMG", "Second"],
    ["IMG", "Third"],
  ]);
});

test("the masthead names the source, links to its site and says the day its articles were published, not which bot published them", () => {
  const page = render({
    sources: [source("Daily", "front-page", "https://www.daily.example.com/world")],
    editions: { daily: edition([article("Lead", 1)]) },
    bots: {},
  });

  const masthead = page.querySelector("main header")!;
  expect(masthead.querySelector("h1")?.textContent).toBe("Daily");
  const site = masthead.querySelector("a")!;
  expect([site.textContent, site.getAttribute("href"), site.target]).toEqual([
    "daily.example.com",
    "https://www.daily.example.com/world",
    "_blank",
  ]);
  expect(masthead.querySelector("time")?.textContent).toBe(
    new Date(2026, 11, 7).toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
  );
  expect(masthead.textContent).not.toContain("editor");
});

const masthead = (page: HTMLElement) => page.querySelector("main header")!;

/** The bot's status in the masthead: what it says, whose face it has and where it leads. */
const status = (page: HTMLElement) => {
  const link = masthead(page).querySelector<HTMLAnchorElement>(
    'a[href^="/messages"]',
  );
  return link === null
    ? undefined
    : [
        link.textContent,
        link.querySelector("svg") !== null,
        link.getAttribute("href"),
      ];
};

const bot = (id: string, name: string): Chats["instances"][string] => ({
  id,
  name,
  avatar: "curious-lion",
  template: "claude",
  config: {},
  plugins: ["news"],
  version: 1,
  triggers: [],
});

/** The app's two bots as the chat knows them, each with its conversation. */
const newsBots: Partial<Chats> = {
  instances: { r1: bot("r1", "News Reader"), e1: bot("e1", "News Editor") },
  direct: { r1: "r1-dm", e1: "e1-dm" },
};

/** What the app tells a bot about a source, as the bot's conversation shows it. */
const told = (id: string, source: string): Chats["chats"][string][number] => ({
  id,
  from: "system",
  text: id,
  data: { newsSource: source },
});

const failed = (id: string): Chats["chats"][string][number] => ({
  id,
  from: "system",
  text: "",
  status: "failed",
});

/** The Daily, with the app's bots made and this in their conversations. */
const dailyWith = (chats: Partial<Chats>) =>
  render(
    { ...daily([article("Lead", 1)]), bots: { reader: "r1", editor: "e1" } },
    { chats: { ...newsBots, ...chats } },
  );

test("Check now has the reader read the open source again, and waits while the request is on its way", async () => {
  const page = dailyWith({});
  expect(status(page)).toBeUndefined();

  const check = () => buttonNamed(masthead(page), "Check now");
  await click(check());
  expect(state.sent).toEqual([["CheckSource", { id: "daily" }]]);

  state.status = { CheckSource: "pending" };
  again();
  expect(check()?.disabled).toBe(true);
});

test("while the reader checks the source, its face and Checking stand in place of Check now and open the reader", async () => {
  const page = dailyWith({
    chats: { "r1-dm": [told("check daily", "daily")] },
    running: { "run-1": "r1-dm" },
  });

  expect(status(page)).toEqual(["News Reader: Checking", true, "/messages/r1-dm"]);
  expect(buttonNamed(masthead(page), "Check now")).toBeUndefined();

  await click(masthead(page).querySelector('a[href^="/messages"]'));
  expect(location.pathname).toBe("/messages/r1-dm");
});

test("once the reader is done, Check now is back", () => {
  const page = dailyWith({
    chats: { "r1-dm": [told("check daily", "daily"), said("Saved 9.", "bot")] },
  });

  expect(status(page)).toBeUndefined();
  expect(buttonNamed(masthead(page), "Check now")).toBeDefined();
});

test("while the editor publishes the source, its face and Publishing show and open the editor", () => {
  const page = dailyWith({
    chats: {
      "r1-dm": [told("check daily", "daily"), said("Saved 9.", "bot")],
      "e1-dm": [told("publish daily", "daily")],
    },
    running: { "run-2": "e1-dm" },
  });

  expect(status(page)).toEqual([
    "News Editor: Publishing",
    true,
    "/messages/e1-dm",
  ]);
  expect(buttonNamed(masthead(page), "Check now")).toBeUndefined();
});

test("a bot at work on another source leaves this one's Check now alone", () => {
  const page = dailyWith({
    chats: {
      "r1-dm": [told("check daily", "daily"), told("check links", "links")],
    },
    running: { "run-1": "r1-dm" },
  });

  expect(status(page)).toBeUndefined();
  expect(buttonNamed(masthead(page), "Check now")).toBeDefined();
});

test("a check whose session failed says so with the reader's face, beside Check now, until the reader does something else", () => {
  const page = dailyWith({
    chats: { "r1-dm": [told("check daily", "daily"), failed("run failed")] },
  });

  expect(status(page)).toEqual([
    "News Reader: Check failed",
    true,
    "/messages/r1-dm",
  ]);
  expect(buttonNamed(masthead(page), "Check now")?.disabled).toBe(false);

  state.chats = {
    ...state.chats,
    chats: {
      "r1-dm": [
        told("check daily", "daily"),
        failed("run failed"),
        said("Sorry, the browser is back.", "bot"),
      ],
    },
  };
  again();
  expect(status(page)).toBeUndefined();
});

test("a publishing that failed says so with the editor's face", () => {
  const page = dailyWith({
    chats: { "e1-dm": [told("publish daily", "daily"), failed("run failed")] },
  });

  expect(status(page)).toEqual([
    "News Editor: Publishing failed",
    true,
    "/messages/e1-dm",
  ]);
});

test("a check the server refuses says why under the masthead", () => {
  state.status = { CheckSource: "failed" };
  const page = render({
    ...daily([article("Lead", 1)]),
    refused: "The News Reader is not made yet. Set up Botdesk first.",
  });

  expect(page.querySelector('main header [role="alert"]')?.textContent).toBe(
    "The News Reader is not made yet. Set up Botdesk first.",
  );
});

test("an article's site under its text is its one link to the original article, which opens outside the page", () => {
  const page = render(
    daily([
      article("Lead", 1, undefined, "https://www.example.com/news/lead?ref=1"),
      article("Second", 2, undefined, "https://blog.example.org/second"),
    ]),
  );

  const links = [...page.querySelectorAll<HTMLAnchorElement>("article a")];
  expect(
    links.map((each) => [
      each.parentElement?.tagName,
      each.textContent,
      each.getAttribute("aria-label"),
      each.getAttribute("href"),
      each.target,
      each.rel,
    ]),
  ).toEqual([
    [
      "FOOTER",
      "example.com",
      "example.com: Lead",
      "https://www.example.com/news/lead?ref=1",
      "_blank",
      "noreferrer",
    ],
    [
      "FOOTER",
      "blog.example.org",
      "blog.example.org: Second",
      "https://blog.example.org/second",
      "_blank",
      "noreferrer",
    ],
  ]);
  // The headline, the picture and the summary are not links.
  expect(page.querySelectorAll("article :is(h2, h3) a")).toHaveLength(0);
  expect(titles(page)).toEqual(["Lead", "Second"]);
});

test("an article shows its picture, and only the lead's is fetched first", () => {
  const page = render(
    daily([
      article("Lead", 1, "https://example.com/lead.jpg"),
      article("Second", 2, "https://example.com/second.jpg"),
    ]),
  );

  const pictures = [...page.querySelectorAll("article img")];
  expect(pictures.map((each) => each.getAttribute("src"))).toEqual([
    "https://example.com/lead.jpg",
    "https://example.com/second.jpg",
  ]);
  expect(pictures.map((each) => each.getAttribute("fetchpriority"))).toEqual([
    "high",
    null,
  ]);
  expect(pictures.map((each) => each.getAttribute("loading"))).toEqual([
    null,
    "lazy",
  ]);
});

test("a picture that does not load gives its place to a dotted box", () => {
  const page = render(daily([article("Lead", 1, "https://example.com/gone.jpg")]));
  expect(missingPictures(page)).toHaveLength(0);

  act(() => {
    page.querySelector("article img")!.dispatchEvent(new Event("error"));
  });
  expect(page.querySelector("article img")).toBeNull();
  expect(missingPictures(page)).toHaveLength(1);
  expect(titles(page)).toEqual(["Lead"]);
});

test("an article's menu offers its comments, the original article and its link", async () => {
  const page = render(
    daily([article("Lead", 1, undefined, "https://www.example.com/lead")]),
  );
  expect(menuItems()).toEqual([]);

  await click(buttonNamed(page, "Options for Lead"));
  expect(menuItems().map((each) => each.textContent)).toEqual([
    "Comment",
    "Open on example.com",
    "Copy link",
  ]);
  const original = menuItems()[1]!;
  expect([
    original.tagName,
    original.getAttribute("href"),
    original.getAttribute("target"),
  ]).toEqual(["A", "https://www.example.com/lead", "_blank"]);
});

test("Comment in an article's menu floats its comments in a panel and marks the article, and the panel's button closes them and takes the mark off", async () => {
  const page = render(daily([article("Lead", 1), article("Second", 2)]));
  expect(comments(page)).toEqual([]);
  expect(marked(page)).toEqual([]);

  await click(buttonNamed(page, "Options for Second"));
  await pick("Comment");

  expect(comments(page)).toEqual([["news-second", "Second"]]);
  const panel = page.querySelector(".news-comments")!;
  expect(panel.getAttribute("aria-label")).toBe("Comments on Second");
  expect(panel.getAttribute("popover")).toBe("manual");
  // The panel is beside the articles, not inside one: it floats.
  expect(panel.closest("article")).toBeNull();
  expect(
    panel.querySelector("[data-comments]")?.getAttribute("data-topic"),
  ).toBe(
    "The user's comments on an article of the News page.\n\nSecond\n\nSecond, at more length.",
  );
  expect(marked(page)).toEqual(["Second"]);

  await click(buttonNamed(panel, "Close comments"));
  expect(comments(page)).toEqual([]);
  expect(marked(page)).toEqual([]);
});

test("comments open on one article at a time, and its menu hides them again", async () => {
  const page = render(daily([article("Lead", 1), article("Second", 2)]));

  await click(buttonNamed(page, "Options for Lead"));
  await pick("Comment");
  await click(buttonNamed(page, "Options for Second"));
  await pick("Comment");
  expect(comments(page)).toEqual([["news-second", "Second"]]);
  expect(marked(page)).toEqual(["Second"]);

  await click(buttonNamed(page, "Options for Second"));
  expect(menuItems()[0]!.textContent).toBe("Hide comments");
  await pick("Hide comments");
  expect(comments(page)).toEqual([]);
  expect(marked(page)).toEqual([]);
});

test("Escape closes the comments and takes the mark off", async () => {
  const page = render(daily([article("Lead", 1)]));
  await click(buttonNamed(page, "Options for Lead"));
  await pick("Comment");
  expect(marked(page)).toEqual(["Lead"]);

  act(() => {
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
  });
  expect(comments(page)).toEqual([]);
  expect(marked(page)).toEqual([]);
});

test("an article with comments says how many under its text and in its menu, counting what you and the bots said, and the count opens them", async () => {
  const page = render(
    daily([article("Lead", 1), article("Second", 2), article("Third", 3)]),
    {
      chats: {
        chats: {
          "news-lead": [
            said("the channel was opened", "system"),
            said("Is the footpath open too?", "user"),
            said("Yes, since six.", "bot"),
          ],
          "news-second": [said("Why?", "user")],
        },
      },
    },
  );

  const counts = [
    ...page.querySelectorAll<HTMLButtonElement>("article footer button"),
  ];
  expect(
    counts.map((each) => [each.getAttribute("aria-label"), each.textContent]),
  ).toEqual([
    ["Comments on Lead", "2 comments"],
    ["Comments on Second", "1 comment"],
  ]);

  await click(buttonNamed(page, "Options for Lead"));
  expect(menuItems()[0]!.textContent).toBe("2 comments");
  await pick("2 comments");
  expect(comments(page)).toEqual([["news-lead", "Lead"]]);
  expect(counts.map((each) => each.getAttribute("aria-expanded"))).toEqual([
    "true",
    "false",
  ]);

  await click(counts[1]);
  expect(comments(page)).toEqual([["news-second", "Second"]]);
});

test("an article that leaves the page takes its comments' panel with it", async () => {
  const page = render(daily([article("Lead", 1), article("Second", 2)]));
  await click(buttonNamed(page, "Options for Second"));
  await pick("Comment");

  state.page = daily([article("Lead", 1)]);
  again();
  expect(comments(page)).toEqual([]);
});

const field = (name: string) =>
  dialog()!.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;

const submit = () => click(buttonNamed(dialog()!, "Add source"));

test("the form adds a source by its address, which needs no https, with the layout picked and a name only when one is given", async () => {
  const page = render({ sources: [source("Daily")], editions: {}, bots: {} });
  await click(buttonNamed(page, "Add a source"));

  expect(
    [...dialog()!.querySelectorAll<HTMLInputElement>('input[name="layout"]')].map(
      (each) => [each.value, each.checked, each.closest("label")?.textContent],
    ),
  ).toEqual([
    ["front-page", true, "Front pageOne lead story, three under it, then the rest."],
    [
      "front-page-2",
      false,
      "Front page 2A block for each section: a lead, stories, headlines.",
    ],
    ["list", false, "ListOne numbered column, most important first."],
    ["magazine", false, "MagazineA grid of pictures with their headlines."],
  ]);

  write(field("url"), " www.theverge.com/tech ");
  // The name the source gets when none is given.
  expect(field("name").placeholder).toBe("theverge.com");
  await click(dialog()!.querySelector('input[value="list"]'));
  await submit();
  expect(state.sent).toEqual([
    ["AddSource", { url: "https://www.theverge.com/tech", layout: "list" }],
  ]);

  write(field("name"), " The Verge ");
  await submit();
  expect(state.sent[1]).toEqual([
    "AddSource",
    { url: "https://www.theverge.com/tech", name: "The Verge", layout: "list" },
  ]);
});

test("the form sends nothing for what is not the address of a site, and says what to write", async () => {
  const page = render({ sources: [], editions: {}, bots: {} });
  await click(buttonNamed(page.querySelector("aside")!, "Add a source"));

  for (const typed of ["", "the verge", "mailto:me@example.com", "localhost"]) {
    write(field("url"), typed);
    await submit();
  }
  expect(state.sent).toEqual([]);
  expect(dialog()!.querySelector('[role="alert"]')?.textContent).toBe(
    "Write the address of a site, such as theverge.com.",
  );
  expect(field("url").getAttribute("aria-invalid")).toBe("true");

  write(field("url"), "theverge.com");
  expect(dialog()!.querySelector('[role="alert"]')).toBeNull();
});

test("once the source is added the form closes and the page goes to it", async () => {
  const page = render({ sources: [], editions: {}, bots: {} });
  await click(buttonNamed(page.querySelector("aside")!, "Add a source"));
  write(field("url"), "https://www.bbc.com/news");
  await submit();

  state.status = { AddSource: "succeeded" };
  again();
  expect(dialog()).toBeNull();
  expect(location.pathname).toBe("/news/sources/bbc-com-news");
});

test("a source the server refuses stays in the form, with the reason", async () => {
  const page = render({ sources: [source("Daily")], editions: {}, bots: {} });
  await click(buttonNamed(page, "Add a source"));
  write(field("url"), "daily.example.com");
  await submit();

  state.status = { AddSource: "failed" };
  state.page = {
    ...state.page,
    refused: "You already follow https://daily.example.com as Daily.",
  };
  again();
  expect(dialog()!.querySelector('[role="alert"]')?.textContent).toBe(
    "You already follow https://daily.example.com as Daily.",
  );
  expect(field("url").value).toBe("daily.example.com");
});

test("a source's menu changes its name and layout and keeps its address", async () => {
  const page = render({
    sources: [source("Daily"), source("Links", "list")],
    editions: {},
    bots: {},
  });

  await click(buttonNamed(page, "Options for Links"));
  expect(menuItems().map((each) => each.textContent)).toEqual([
    "Name and layout",
    "Remove",
  ]);
  await pick("Name and layout");

  expect(dialog()!.querySelector('input[name="url"]')).toBeNull();
  expect(field("name").value).toBe("Links");
  expect(
    dialog()!.querySelector<HTMLInputElement>('input[name="layout"]:checked')
      ?.value,
  ).toBe("list");

  write(field("name"), "Link Digest");
  await click(dialog()!.querySelector('input[value="magazine"]'));
  await click(buttonNamed(dialog()!, "Save"));
  expect(state.sent).toEqual([
    ["ChangeSource", { id: "links", name: "Link Digest", layout: "magazine" }],
  ]);
});

test("a source saved with no name is called by its site", async () => {
  const page = render({
    sources: [source("Links", "list", "https://www.links.example.org/top")],
    editions: {},
    bots: {},
  });
  await click(buttonNamed(page, "Options for Links"));
  await pick("Name and layout");

  write(field("name"), "  ");
  await click(buttonNamed(dialog()!, "Save"));
  expect(state.sent).toEqual([
    ["ChangeSource", { id: "links", name: "links.example.org", layout: "list" }],
  ]);
});

test("a source's menu removes it once the user has said so", async () => {
  const page = render({ sources: [source("Daily")], editions: {}, bots: {} });

  await click(buttonNamed(page, "Options for Daily"));
  await pick("Remove");
  expect(dialog()!.textContent).toContain("Remove Daily?");
  expect(state.sent).toEqual([]);

  await click(buttonNamed(dialog()!, "Cancel"));
  expect(dialog()).toBeNull();
  expect(state.sent).toEqual([]);

  await click(buttonNamed(page, "Options for Daily"));
  await pick("Remove");
  await click(buttonNamed(dialog()!, "Remove"));
  expect(state.sent).toEqual([["RemoveSource", { id: "daily" }]]);
  expect(dialog()).toBeNull();
});
