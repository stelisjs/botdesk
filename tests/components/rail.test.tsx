import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, test } from "vitest";
import { Rail } from "../../ui/botbook/Rail.tsx";
import { useRoute } from "../../ui/botbook/route.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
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
  ...page.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Botbook"] a'),
];

const link = (page: HTMLElement, name: string) =>
  links(page).find((each) => each.textContent === name)!;

const current = (page: HTMLElement) =>
  links(page)
    .filter((each) => each.getAttribute("aria-current") === "page")
    .map((each) => each.textContent);

test("the rail lists Feed, Messages, then each app with a page", () => {
  const page = render("/");

  expect(links(page).map((each) => each.textContent)).toEqual([
    "Feed",
    "Messages",
    "Databases",
    "News",
  ]);
  expect(links(page).map((each) => each.getAttribute("href"))).toEqual([
    "/",
    "/messages",
    "/databases",
    "/news",
  ]);
});

test("the rail marks the open page, and a click on Databases opens that page", async () => {
  const page = render("/");

  expect(current(page)).toEqual(["Feed"]);
  await act(async () => link(page, "Databases").click());
  expect(location.pathname).toBe("/databases");
  expect(current(page)).toEqual(["Databases"]);

  await act(async () => link(page, "Feed").click());
  expect(location.pathname).toBe("/");
  expect(current(page)).toEqual(["Feed"]);
});

test("the rail marks Databases while a table is open", () => {
  const page = render("/databases/companies");

  expect(current(page)).toEqual(["Databases"]);
});

test("the rail marks News on the News page", () => {
  expect(current(render("/news"))).toEqual(["News"]);
});

test("the rail marks nothing on a bot's page", () => {
  expect(current(render("/bots/scout/files"))).toEqual([]);
});

test("the rail marks Messages while a conversation is open", () => {
  expect(current(render("/messages"))).toEqual(["Messages"]);
  act(() => root?.unmount());
  expect(current(render("/messages/dm-scout"))).toEqual(["Messages"]);
});
