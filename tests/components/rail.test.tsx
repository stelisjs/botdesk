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

test("the rail lists Home, Bots, then each app with a page", () => {
  const page = render("/");

  expect(links(page).map((each) => each.textContent)).toEqual([
    "Home",
    "Bots",
    "Catalogues",
  ]);
  expect(links(page).map((each) => each.getAttribute("href"))).toEqual([
    "/",
    "/bots",
    "/catalogues",
  ]);
});

test("the rail marks the open page, and a click on Catalogues opens that page", async () => {
  const page = render("/");

  expect(current(page)).toEqual(["Home"]);
  await act(async () => link(page, "Catalogues").click());
  expect(location.pathname).toBe("/catalogues");
  expect(current(page)).toEqual(["Catalogues"]);

  await act(async () => link(page, "Home").click());
  expect(location.pathname).toBe("/");
  expect(current(page)).toEqual(["Home"]);
});

test("the rail marks Catalogues while a catalogue is open", () => {
  const page = render("/catalogues/companies");

  expect(current(page)).toEqual(["Catalogues"]);
});

test("the rail marks Bots on a bot's page and its tabs", () => {
  expect(current(render("/bots"))).toEqual(["Bots"]);
  act(() => root?.unmount());
  expect(current(render("/bots/scout/files"))).toEqual(["Bots"]);
});
