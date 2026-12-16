import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, test, vi } from "vitest";
import type { RailPage } from "../../ui/botdesk/railStore.ts";
import { Rail } from "../../ui/botdesk/Rail.tsx";
import { useRoute } from "../../ui/botdesk/route.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

/** Both apps are on unless a test says otherwise. */
const state = vi.hoisted(() => ({
  rail: { enabled: ["feed", "news"], hidden: [] } as RailPage,
}));

vi.mock("../../ui/botdesk/railStore.ts", () => ({
  useRail: <Selected,>(select: (rail: RailPage) => Selected) =>
    select(state.rail),
}));

let root: Root | undefined;

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  state.rail = { enabled: ["feed", "news"], hidden: [] };
  history.replaceState(null, "", "/");
  document.body.innerHTML = "";
});

function RailAtRoute() {
  return <Rail route={useRoute()} />;
}

function render(path: string) {
  history.replaceState(null, "", path);
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root!.render(<RailAtRoute />));
  return container;
}

const links = (page: HTMLElement) => [
  ...page.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Botdesk"] a'),
];

const link = (page: HTMLElement, name: string) =>
  links(page).find((each) => each.textContent === name)!;

const current = (page: HTMLElement) =>
  links(page)
    .filter((each) => each.getAttribute("aria-current") === "page")
    .map((each) => each.textContent);

test("the rail lists Messages, then each app with a page, and Apps at its foot", () => {
  const page = render("/");

  expect(links(page).map((each) => each.textContent)).toEqual([
    "Messages",
    "Feed",
    "News",
    "Apps",
  ]);
  expect(links(page).map((each) => each.getAttribute("href"))).toEqual([
    "/messages",
    "/feed",
    "/news",
    "/apps",
  ]);
});

test("a line parts the pages of the apps from Messages", () => {
  const page = render("/");

  const line = page.querySelector("nav hr")!;
  expect(line.previousElementSibling?.textContent).toBe("Messages");
  expect(line.nextElementSibling?.textContent).toBe("Feed");
});

test("an app taken off the rail is left out, and the line with the last of them", () => {
  state.rail = { enabled: ["feed", "news"], hidden: ["feed"] };
  const page = render("/");
  expect(links(page).map((each) => each.textContent)).toEqual([
    "Messages",
    "News",
    "Apps",
  ]);
  expect(page.querySelector("nav hr")).not.toBeNull();
  act(() => root?.unmount());

  state.rail = { enabled: ["feed", "news"], hidden: ["feed", "news"] };
  const bare = render("/");
  expect(links(bare).map((each) => each.textContent)).toEqual([
    "Messages",
    "Apps",
  ]);
  expect(bare.querySelector("nav hr")).toBeNull();
});

test("the rail shows no app before the user turns one on, and then the ones that are on", () => {
  state.rail = { enabled: [], hidden: [] };
  const bare = render("/");
  expect(links(bare).map((each) => each.textContent)).toEqual([
    "Messages",
    "Apps",
  ]);
  expect(bare.querySelector("nav hr")).toBeNull();
  act(() => root?.unmount());

  state.rail = { enabled: ["news"], hidden: [] };
  expect(links(render("/")).map((each) => each.textContent)).toEqual([
    "Messages",
    "News",
    "Apps",
  ]);
});

test("the rail shows no app until it knows which are on", () => {
  state.rail = {};

  expect(links(render("/")).map((each) => each.textContent)).toEqual([
    "Messages",
    "Apps",
  ]);
});

test("the rail marks Apps on the Apps page", () => {
  expect(current(render("/apps"))).toEqual(["Apps"]);
});

test("the rail marks the open page, and a click on Feed opens that page", async () => {
  const page = render("/");

  expect(current(page)).toEqual(["Messages"]);
  await act(async () => link(page, "Feed").click());
  expect(location.pathname).toBe("/feed");
  expect(current(page)).toEqual(["Feed"]);

  await act(async () => link(page, "Messages").click());
  expect(location.pathname).toBe("/messages");
  expect(current(page)).toEqual(["Messages"]);
});

test("the rail marks News on the News page, and while its database or a table is open", async () => {
  expect(current(render("/news"))).toEqual(["News"]);
  act(() => root?.unmount());
  expect(current(render("/news/database"))).toEqual(["News"]);
  act(() => root?.unmount());
  const page = render("/news/database/companies");
  expect(current(page)).toEqual(["News"]);

  await act(async () => link(page, "News").click());
  expect(location.pathname).toBe("/news");
});

test("the rail marks Messages while a conversation is open", () => {
  expect(current(render("/messages"))).toEqual(["Messages"]);
  act(() => root?.unmount());
  expect(current(render("/messages/dm-scout"))).toEqual(["Messages"]);
});
