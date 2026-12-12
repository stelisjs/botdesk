import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { chatProjection } from "stelisjs";
import type { Chats } from "stelisjs/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Edition } from "../../apps/news/projection.ts";
import type { Article } from "../../apps/news/schema.ts";
import { News } from "../../apps/news/ui/News.tsx";
import type { NewsPage } from "../../apps/news/ui/newsStore.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({
  page: {} as NewsPage,
  chats: {} as Chats,
}));

vi.mock("../../apps/news/ui/newsStore.ts", () => ({
  useNews: <Selected,>(select: (page: NewsPage) => Selected) =>
    select(state.page),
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
  history.replaceState(null, "", "/news");
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  vi.useRealTimers();
  document.body.innerHTML = "";
});

function render(page: NewsPage, chats: Chats["chats"] = {}) {
  state.page = page;
  state.chats = { ...chatProjection.initial(), chats };
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root!.render(<News />));
  return container;
}

const article = (
  title: string,
  priority: number,
  picture?: string,
  link?: string,
): Article => ({
  id: title.toLowerCase(),
  title,
  description: `${title}, at more length.`,
  priority,
  ...(picture === undefined ? {} : { picture }),
  ...(link === undefined ? {} : { link }),
});

const edition = (articles: Article[]): Edition => ({
  articles,
  bot: "scout",
  publishedAt: new Date(2026, 11, 7, 7, 5).toISOString(),
});

const said = (
  id: string,
  from: "user" | "bot" | "system",
): Chats["chats"][string][number] => ({
  id,
  from,
  text: id,
  ...(from === "bot" ? { authorId: "scout" } : {}),
});

const commentButtons = (page: HTMLElement) =>
  [...page.querySelectorAll<HTMLButtonElement>('button[aria-label^="Comments on"]')];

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

test("the page shows nothing until it has the front page", () => {
  expect(render({}).innerHTML).toBe("");
});

test("before a bot publishes, the page says where the articles come from", () => {
  const page = render({ edition: null });

  expect(page.querySelector("h1")?.textContent).toBe("No news yet");
  expect(page.textContent).toContain(
    "A bot that uses the news app publishes its articles here.",
  );
});

test("the most important article leads, three follow as top stories and the rest as more news", () => {
  const page = render({
    edition: edition([
      article("Fifth", 3),
      article("Second", 2),
      article("Lead", 1),
      article("Third", 2),
      article("Fourth", 2),
      article("Sixth", 5),
    ]),
  });

  expect(titles(page)).toEqual([
    "Lead",
    "Second",
    "Third",
    "Fourth",
    "Fifth",
    "Sixth",
  ]);
  expect(page.querySelector("h2")?.textContent).toBe("Lead");
  expect(page.querySelector("h2")?.closest("article")?.textContent).toContain(
    "Lead, at more length.",
  );
  expect(titles(section(page, "Top stories"))).toEqual([
    "Second",
    "Third",
    "Fourth",
  ]);
  expect(titles(section(page, "More news"))).toEqual(["Fifth", "Sixth"]);
});

test("one article is the whole front page, without the sections under it", () => {
  const page = render({ edition: edition([article("Lead", 4)]) });

  expect(titles(page)).toEqual(["Lead"]);
  expect(page.querySelectorAll("section")).toHaveLength(0);
});

test("the masthead says the day of the edition, and not which bot published it", () => {
  const page = render({ edition: edition([article("Lead", 1)]) });

  const masthead = page.querySelector("header")!;
  expect(masthead.querySelector("h1")?.textContent).toBe("News");
  expect(masthead.textContent).toBe(
    `News${new Date(2026, 11, 7).toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    })}`,
  );
  expect(masthead.querySelector("a")).toBeNull();
});

test("an article's headline opens the original article outside the page, and the article names its site", () => {
  const page = render({
    edition: edition([
      article("Lead", 1, undefined, "https://www.example.com/news/lead?ref=1"),
      article("Second", 2, undefined, "https://blog.example.org/second"),
    ]),
  });

  const links = [...page.querySelectorAll<HTMLAnchorElement>("article a")];
  expect(
    links.map((each) => [
      each.closest("h2, h3")?.tagName,
      each.textContent,
      each.getAttribute("href"),
      each.target,
      each.rel,
    ]),
  ).toEqual([
    ["H2", "Lead", "https://www.example.com/news/lead?ref=1", "_blank", "noreferrer"],
    ["H3", "Second", "https://blog.example.org/second", "_blank", "noreferrer"],
  ]);
  expect(
    [...page.querySelectorAll("article footer")].map((each) => each.textContent),
  ).toEqual(["Commentexample.com", "Commentblog.example.org"]);
});

test("an article published before links were needed has a headline that opens nothing", () => {
  const page = render({ edition: edition([article("Lead", 1)]) });

  expect(titles(page)).toEqual(["Lead"]);
  expect(page.querySelector("article a")).toBeNull();
  expect(page.querySelector("article footer")?.textContent).toBe("Comment");
});

test("an article shows its picture, and only the lead's is fetched first", () => {
  const page = render({
    edition: edition([
      article("Lead", 1, "https://example.com/lead.jpg"),
      article("Second", 2, "https://example.com/second.jpg"),
      article("Third", 3),
    ]),
  });

  const pictures = [...page.querySelectorAll("img")];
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

test("an article published before pictures were needed has a dotted box where its picture would be", () => {
  const page = render({
    edition: edition([
      article("Lead", 1, "https://example.com/lead.jpg"),
      article("Second", 2),
    ]),
  });

  expect(missingPictures(page)).toHaveLength(1);
  expect(
    missingPictures(page)[0]!.closest("article")?.querySelector("h3")
      ?.textContent,
  ).toBe("Second");
});

test("a picture that does not load gives its place to a dotted box", () => {
  const page = render({
    edition: edition([article("Lead", 1, "https://example.com/gone.jpg")]),
  });
  expect(missingPictures(page)).toHaveLength(0);

  act(() => {
    page.querySelector("img")!.dispatchEvent(new Event("error"));
  });
  expect(page.querySelector("img")).toBeNull();
  expect(missingPictures(page)).toHaveLength(1);
  expect(titles(page)).toEqual(["Lead"]);
});

const comments = (page: HTMLElement) =>
  [...page.querySelectorAll("[data-comments]")].map((each) => [
    each.getAttribute("data-comments"),
    each.textContent,
  ]);

test("an article's button shows its comments under it, in the channel named by its id and about the article, and hides them again", async () => {
  const page = render({
    edition: edition([article("Lead", 1), article("Second", 2)]),
  });

  const buttons = commentButtons(page);
  expect(buttons.map((each) => each.getAttribute("aria-label"))).toEqual([
    "Comments on Lead",
    "Comments on Second",
  ]);
  expect(buttons.map((each) => each.textContent)).toEqual([
    "Comment",
    "Comment",
  ]);
  expect(comments(page)).toEqual([]);

  await act(async () => buttons[1]!.click());
  expect(comments(page)).toEqual([["news-second", "Second"]]);
  expect(page.querySelector("[data-comments]")?.getAttribute("data-topic")).toBe(
    "The user's comments on an article of the News page.\n\nSecond\n\nSecond, at more length.",
  );
  expect(
    page.querySelector("[data-comments]")!.closest("article")?.querySelector("h3")
      ?.textContent,
  ).toBe("Second");
  expect(buttons.map((each) => each.getAttribute("aria-expanded"))).toEqual([
    "false",
    "true",
  ]);

  await act(async () => buttons[1]!.click());
  expect(comments(page)).toEqual([]);
});

test("an article with comments says how many, counting what you and the bots said", () => {
  const page = render(
    { edition: edition([article("Lead", 1), article("Second", 2)]) },
    {
      "news-lead": [
        said("the channel was opened", "system"),
        said("Is the footpath open too?", "user"),
        said("Yes, since six.", "bot"),
      ],
      "news-second": [said("Why?", "user")],
    },
  );

  expect(commentButtons(page).map((each) => each.textContent)).toEqual([
    "2 comments",
    "1 comment",
  ]);
});
