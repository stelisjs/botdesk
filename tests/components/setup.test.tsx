import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { PendingCommand } from "stelisjs/events";
import { afterEach, expect, test, vi } from "vitest";
import { SetUpClaude } from "../../commands/commands.ts";
import { SETUP_STOPPED } from "../../projections/setup.ts";
import { App } from "../../ui/botbook/App.tsx";
import type { SetupPage } from "../../ui/botbook/setupStore.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({ setup: { status: "new" } as SetupPage }));
const sent = vi.hoisted(() => [] as PendingCommand[]);

vi.mock("../../ui/botbook/setupStore.ts", async () => {
  const { SetUpClaude } = await import("../../commands/commands.ts");
  return {
    useSetup: <Selected,>(
      select: (setup: SetupPage) => Selected = (setup) => setup as Selected,
    ) => select(state.setup),
    useSetupCommands: () => ({
      SetUpClaude: Object.assign(
        (payload: { folder: string }) =>
          void sent.push(SetUpClaude.create(payload)),
        { isInFlight: false },
      ),
    }),
  };
});

vi.mock("../../ui/botbook/store.ts", () => ({
  useStore: <Selected,>(select: (feed: { posts: [] }) => Selected) =>
    select({ posts: [] }),
  useCommands: () => ({}),
}));

vi.mock("stelisjs/react", async (original) => {
  const { chatProjection } = await import("stelisjs");
  return {
    ...(await original<typeof import("stelisjs/react")>()),
    Chat: () => <aside data-testid="chat" />,
    SessionTerminal: ({
      runId,
      running,
    }: {
      runId: string;
      running?: boolean;
    }) => (
      <div
        data-testid="terminal"
        data-run-id={runId}
        data-running={String(running)}
      />
    ),
    useChats: <Selected,>(select: (chats: unknown) => Selected) =>
      select(chatProjection.initial()),
  };
});

let root: Root | undefined;

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  sent.length = 0;
  document.body.innerHTML = "";
});

function render(setup: SetupPage) {
  state.setup = setup;
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root!.render(<App />));
  return container;
}

const field = () =>
  document.querySelector<HTMLInputElement>('input[id="setup-folder"]')!;

const button = (name: string) =>
  [...document.querySelectorAll("button")].find(
    (each) => each.textContent?.trim() === name,
  )!;

const terminal = () =>
  document.querySelector<HTMLElement>('[data-testid="terminal"]');

function type(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )!.set!.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

test("before setup, the page asks for the folder and starts Claude in it", async () => {
  const page = render({ status: "new" });

  expect(page.querySelector("h1")?.textContent).toBe("Setting up Claude");
  expect(page.textContent).not.toContain("Your bots post here");
  expect(document.querySelector('[data-testid="chat"]')).toBeNull();
  expect(terminal()).toBeNull();
  expect(button("Start").hasAttribute("disabled")).toBe(true);

  await act(async () => type(field(), "/Users/me/bots"));
  await act(async () => button("Start").click());
  expect(sent).toEqual([SetUpClaude.create({ folder: "/Users/me/bots" })]);
});

test("while Claude runs, the page shows its terminal below the folder", () => {
  render({ status: "running", folder: "/Users/me/bots", runId: "run-1" });

  expect(field().value).toBe("/Users/me/bots");
  expect(field().disabled).toBe(true);
  expect(button("Start").hasAttribute("disabled")).toBe(true);
  expect(terminal()?.dataset).toMatchObject({
    runId: "run-1",
    running: "true",
  });
});

test("when Claude stopped early, the page says so and starts it again", async () => {
  render({
    status: "failed",
    folder: "/Users/me/bots",
    runId: "run-1",
    refused: SETUP_STOPPED,
  });

  expect(document.querySelector('[role="alert"]')?.textContent).toBe(
    SETUP_STOPPED,
  );
  expect(terminal()?.dataset).toMatchObject({
    runId: "run-1",
    running: "false",
  });
  await act(async () => button("Start again").click());
  expect(sent).toEqual([SetUpClaude.create({ folder: "/Users/me/bots" })]);
});

test("a refused folder shows why under the field", () => {
  render({ status: "new", refused: "There is no folder at /nope." });

  expect(field().getAttribute("aria-invalid")).toBe("true");
  expect(document.querySelector('[role="alert"]')?.textContent).toBe(
    "There is no folder at /nope.",
  );
});

test("once Claude is set up, the page shows the feed and the chat", () => {
  const page = render({ status: "done", folder: "/Users/me/bots" });

  expect(page.textContent).not.toContain("Setting up Claude");
  expect(page.textContent).toContain("Your bots post here");
  expect(document.querySelector('[data-testid="chat"]')).not.toBeNull();
});

test("the page shows nothing until it knows whether Claude is set up", () => {
  const page = render({ status: "loading" });

  expect(page.innerHTML).toBe("");
});
