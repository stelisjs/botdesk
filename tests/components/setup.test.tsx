import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { PendingCommand } from "stelisjs/events";
import type { ChatProps } from "stelisjs/react";
import { afterEach, expect, test, vi } from "vitest";
import { SetUpClaude } from "../../commands/commands.ts";
import { SETUP_STOPPED } from "../../projections/setup.ts";
import { App } from "../../ui/botbook/App.tsx";
import type { DatabasePage } from "../../ui/botbook/databaseStore.ts";
import type { Desktop } from "../../ui/botbook/desktop.ts";
import type { SetupPage } from "../../ui/botbook/setupStore.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({ setup: { status: "new" } as SetupPage }));
const sent = vi.hoisted(() => [] as PendingCommand[]);
const chat = vi.hoisted(() => ({ props: undefined as ChatProps | undefined }));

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

vi.mock("../../ui/botbook/activityStore.ts", () => ({
  useActivity: <Selected,>(select: (activity: { latest: [] }) => Selected) =>
    select({ latest: [] }),
}));

vi.mock("../../ui/botbook/profileStore.ts", () => ({
  useProfileCommands: () => ({}),
}));

vi.mock("../../ui/botbook/databaseStore.ts", () => ({
  useDatabase: <Selected,>(select: (page: DatabasePage) => Selected) =>
    select({ tables: {}, changes: {}, entries: {} }),
  useDatabaseCommands: () => ({}),
}));

vi.mock("stelisjs/react", async (original) => {
  const { chatProjection } = await import("stelisjs");
  return {
    ...(await original<typeof import("stelisjs/react")>()),
    Chat: (props: ChatProps) => {
      chat.props = props;
      return <aside data-testid="chat" />;
    },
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
  chat.props = undefined;
  delete (window as { botbook?: Desktop }).botbook;
  history.replaceState(null, "", "/");
  document.body.innerHTML = "";
});

function inBotbooksWindow(...picked: (string | undefined)[]) {
  const pickFolder = vi.fn(async (_defaultPath?: string) => picked.shift());
  const showInFolder = vi.fn(async (_path: string) => {});
  Object.assign(window, {
    botbook: { pickFolder, showInFolder } satisfies Desktop,
  });
  return pickFolder;
}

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

test("while Claude Code starts, the page says so without a terminal", () => {
  render({ status: "starting", folder: "/Users/me/bots", runId: "run-1" });

  expect(field().disabled).toBe(true);
  expect(button("Start").hasAttribute("disabled")).toBe(true);
  expect(document.querySelector('[role="status"]')?.textContent).toBe(
    "Starting Claude Code…",
  );
  expect(terminal()).toBeNull();
});

test("once Claude Code has started, the page shows its terminal below the folder", () => {
  render({ status: "running", folder: "/Users/me/bots", runId: "run-1" });

  expect(field().value).toBe("/Users/me/bots");
  expect(field().disabled).toBe(true);
  expect(button("Start").hasAttribute("disabled")).toBe(true);
  expect(terminal()?.dataset.runId).toBe("run-1");
});

test("when Claude stopped early, the page closes the terminal, says so and starts it again", async () => {
  render({
    status: "failed",
    folder: "/Users/me/bots",
    runId: "run-1",
    refused: SETUP_STOPPED,
  });

  expect(document.querySelector('[role="alert"]')?.textContent).toBe(
    SETUP_STOPPED,
  );
  expect(terminal()).toBeNull();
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

test("once Claude is set up, the rail switches between the feed and the databases", async () => {
  const page = render({ status: "done", folder: "/Users/me/bots" });
  const link = (name: string) =>
    [
      ...page.querySelectorAll<HTMLAnchorElement>(
        'nav[aria-label="Botbook"] a',
      ),
    ].find((each) => each.textContent === name)!;

  expect(link("Feed").getAttribute("aria-current")).toBe("page");
  await act(async () => link("Databases").click());
  expect(location.pathname).toBe("/databases");
  expect(link("Databases").getAttribute("aria-current")).toBe("page");
  expect(page.textContent).toContain("No tables yet");
  expect(page.textContent).not.toContain("Your bots post here");

  await act(async () => link("Feed").click());
  expect(location.pathname).toBe("/");
  expect(page.textContent).toContain("Your bots post here");
});

test("the page shows nothing until it knows whether Claude is set up", () => {
  const page = render({ status: "loading" });

  expect(page.innerHTML).toBe("");
});

test("in Botbook's window, the page picks the folder and starts Claude in it", async () => {
  const pickFolder = inBotbooksWindow(undefined, "/Users/me/bots");
  const page = render({ status: "new" });

  expect(field()).toBeNull();
  await act(async () => button("Choose folder…").click());
  expect(pickFolder).toHaveBeenLastCalledWith(undefined);
  expect(sent).toEqual([]);

  await act(async () => button("Choose folder…").click());
  expect(sent).toEqual([SetUpClaude.create({ folder: "/Users/me/bots" })]);
  expect(page.querySelector("#setup-folder")?.textContent).toBe(
    "/Users/me/bots",
  );
});

test("in Botbook's window, when Claude stopped early, the page starts it again or picks another folder from the one it used", async () => {
  const pickFolder = inBotbooksWindow("/Users/me/other");
  render({ status: "failed", folder: "/Users/me/bots", runId: "run-1" });

  expect(document.querySelector('[role="alert"]')?.textContent).toBe(
    SETUP_STOPPED,
  );
  await act(async () => button("Start again").click());
  expect(sent).toEqual([SetUpClaude.create({ folder: "/Users/me/bots" })]);

  await act(async () => button("Choose folder…").click());
  expect(pickFolder).toHaveBeenLastCalledWith("/Users/me/bots");
  expect(sent.at(-1)).toEqual(
    SetUpClaude.create({ folder: "/Users/me/other" }),
  );
});

test("in Botbook's window, the chat picks a conversation's folder from the folder Claude was set up in", async () => {
  const pickFolder = inBotbooksWindow("/Users/me/bots/notes");
  render({ status: "done", folder: "/Users/me/bots" });

  expect(await chat.props?.pickFolder?.()).toBe("/Users/me/bots/notes");
  expect(pickFolder).toHaveBeenLastCalledWith("/Users/me/bots");
});

test("outside Botbook's window, the chat asks for a conversation's folder as a typed path", () => {
  render({ status: "done", folder: "/Users/me/bots" });

  expect(chat.props).toBeDefined();
  expect(chat.props?.pickFolder).toBeUndefined();
});

function chatStoreShowing(chat: Record<string, unknown>) {
  const dispatched: [string, object][] = [];
  Object.assign(globalThis, {
    __stelis__: {
      stores: [
        {
          system: true,
          commands: ["stelis.ShowChat", "stelis.CloseChat"],
          state: () => ({
            screen: "chat",
            chat: {
              settings: false,
              newBot: false,
              newChannel: false,
              ...chat,
            },
          }),
          dispatch: async (type: string, payload: object) =>
            void dispatched.push([type, payload]),
        },
      ],
    },
  });
  return dispatched;
}

test("a conversation the chat is asked to show, as by a chat window's expand button, opens on the Messages page", async () => {
  const dispatched = chatStoreShowing({ channel: "launch" });
  render({ status: "done", folder: "/Users/me/bots" });

  await act(async () => chat.props!.onOpenChange!(true));

  expect(location.pathname).toBe("/messages/launch");
  expect(chat.props!.open).toBe(false);
  expect(chat.props!.launcher).toBe("none");
  expect(dispatched).toEqual([
    ["stelis.CloseChat", {}],
    ["stelis.CloseChatWindow", { channel: "launch" }],
  ]);
  delete (globalThis as { __stelis__?: unknown }).__stelis__;
});

test("making a bot still opens the chat's dialog", async () => {
  const dispatched = chatStoreShowing({ newBot: true });
  render({ status: "done", folder: "/Users/me/bots" });

  await act(async () => chat.props!.onOpenChange!(true));

  expect(location.pathname).toBe("/");
  expect(chat.props!.open).toBe(true);
  expect(dispatched).toEqual([]);

  await act(async () => chat.props!.onOpenChange!(false));
  expect(chat.props!.open).toBe(false);
  delete (globalThis as { __stelis__?: unknown }).__stelis__;
});
