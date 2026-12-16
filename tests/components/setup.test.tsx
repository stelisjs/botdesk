import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { PendingCommand } from "stelisjs/events";
import type { ChatProps } from "stelisjs/react";
import { afterEach, expect, test, vi } from "vitest";
import { NameUser, SetUpClaude } from "../../commands/commands.ts";
import { SETUP_STOPPED } from "../../projections/setup.ts";
import { App } from "../../ui/botdesk/App.tsx";
import type { DatabasePage } from "../../apps/news/ui/databaseStore.ts";
import type { Desktop } from "../../ui/botdesk/desktop.ts";
import type { SetupPage } from "../../ui/botdesk/setupStore.ts";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const state = vi.hoisted(() => ({ setup: { status: "new" } as SetupPage }));
const sent = vi.hoisted(() => [] as PendingCommand[]);
const chat = vi.hoisted(() => ({ props: undefined as ChatProps | undefined }));

vi.mock("../../ui/botdesk/setupStore.ts", async () => {
  const { NameUser, SetUpClaude } = await import(
    "../../commands/commands.ts"
  );
  return {
    useSetup: <Selected,>(
      select: (setup: SetupPage) => Selected = (setup) => setup as Selected,
    ) => select(state.setup),
    useSetupCommands: () => ({
      NameUser: Object.assign(
        (payload: { name: string }) => void sent.push(NameUser.create(payload)),
        { isInFlight: false },
      ),
      SetUpClaude: Object.assign(
        (payload: { folder: string }) =>
          void sent.push(SetUpClaude.create(payload)),
        { isInFlight: false },
      ),
    }),
  };
});

vi.mock("../../ui/botdesk/store.ts", () => ({
  useCommands: () => ({}),
}));

vi.mock("../../apps/feed/ui/feedStore.ts", () => ({
  useFeed: <Selected,>(select: (feed: { posts: [] }) => Selected) =>
    select({ posts: [] }),
  useFeedCommands: () => ({}),
}));

vi.mock("../../apps/feed/ui/activityStore.ts", () => ({
  useActivity: <Selected,>(select: (activity: { latest: [] }) => Selected) =>
    select({ latest: [] }),
}));

/** Both apps are on unless a test says otherwise. */
const rail = vi.hoisted(() => ({ enabled: ["feed", "news"] }));

vi.mock("../../ui/botdesk/railStore.ts", () => ({
  useRail: <Selected,>(
    select: (rail: { enabled: string[]; hidden: string[] }) => Selected,
  ) => select({ enabled: rail.enabled, hidden: [] }),
  useRailCommands: () => ({}),
}));

vi.mock("../../ui/botdesk/appsStore.ts", () => ({
  useApps: <Selected,>(select: (list: { apps: [] }) => Selected) =>
    select({ apps: [] }),
  useAppsCommands: () => ({ ListApps: () => {} }),
}));

vi.mock("../../apps/news/ui/newsStore.ts", () => ({
  useNews: <Selected,>(
    select: (page: { sources: []; editions: {}; bots: {} }) => Selected,
  ) => select({ sources: [], editions: {}, bots: {} }),
  useNewsCommands: () => ({}),
}));

vi.mock("../../apps/news/ui/databaseStore.ts", () => ({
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
  rail.enabled = ["feed", "news"];
  delete (window as { botdesk?: Desktop }).botdesk;
  history.replaceState(null, "", "/");
  document.body.innerHTML = "";
});

function inBotdesksWindow(...picked: (string | undefined)[]) {
  const pickFolder = vi.fn(async (_defaultPath?: string) => picked.shift());
  Object.assign(window, { botdesk: { pickFolder } satisfies Desktop });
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

const nameField = () =>
  document.querySelector<HTMLInputElement>('input[id="setup-name"]')!;

const currentStep = () =>
  document.querySelector('nav[aria-label="Setup"] [aria-current="step"]')
    ?.textContent;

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

test("before setup, the page first asks what the bots should call the user", async () => {
  const page = render({ status: "new" });

  expect(page.querySelector("h1")?.textContent).toBe(
    "What should your bots call you?",
  );
  expect(currentStep()).toBe("1Your name");
  expect(page.querySelector('nav[aria-label="Botdesk"]')).toBeNull();
  expect(document.querySelector('[data-testid="chat"]')).toBeNull();
  expect(field()).toBeNull();

  await act(async () => type(nameField(), "  Dom  "));
  await act(async () => button("Continue").click());
  expect(sent).toEqual([NameUser.create({ name: "Dom" })]);
});

test("the name step refuses an empty name and says so under the field", async () => {
  render({ status: "new" });

  await act(async () => type(nameField(), "   "));
  await act(async () => button("Continue").click());
  expect(sent).toEqual([]);
  expect(nameField().getAttribute("aria-invalid")).toBe("true");
  expect(document.querySelector('[role="alert"]')?.textContent).toBe(
    "Write the name your bots should use.",
  );

  await act(async () => type(nameField(), "D"));
  expect(document.querySelector('[role="alert"]')).toBeNull();
});

test("Back returns to the name, and Continue with the same name sends nothing", async () => {
  render({ name: "Dom", status: "new" });

  await act(async () => button("Back").click());
  expect(currentStep()).toBe("1Your name");
  expect(nameField().value).toBe("Dom");

  await act(async () => button("Continue").click());
  expect(sent).toEqual([]);
  expect(currentStep()).toBe("2Claude Code");
});

test("a setup from before Botdesk asked for a name asks for it and nothing else", async () => {
  const page = render({ status: "done", folder: "/Users/me/bots" });

  expect(currentStep()).toBe("1Your name");
  expect(document.querySelector('[data-testid="chat"]')).toBeNull();

  await act(async () => type(nameField(), "Dom"));
  await act(async () => button("Continue").click());
  expect(sent).toEqual([NameUser.create({ name: "Dom" })]);
});

test("once the user has a name, the page asks for the folder and starts Claude in it", async () => {
  const page = render({ name: "Dom", status: "new" });

  expect(page.querySelector("h1")?.textContent).toBe(
    "Confirm a Claude Code session",
  );
  expect(currentStep()).toBe("2Claude Code");
  expect(document.querySelector('[data-testid="chat"]')).toBeNull();
  expect(terminal()).toBeNull();
  expect(button("Start").hasAttribute("disabled")).toBe(true);

  await act(async () => type(field(), "/Users/me/bots"));
  await act(async () => button("Start").click());
  expect(sent).toEqual([SetUpClaude.create({ folder: "/Users/me/bots" })]);
});

test("while Claude Code starts, the page says so and shows its terminal, where it may ask to trust the folder", () => {
  render({
    name: "Dom",
    status: "starting",
    folder: "/Users/me/bots",
    runId: "run-1",
  });

  expect(field().disabled).toBe(true);
  expect(button("Start").hasAttribute("disabled")).toBe(true);
  expect(button("Back").hasAttribute("disabled")).toBe(true);
  expect(document.querySelector('[role="status"]')?.textContent).toContain(
    "Starting Claude Code…",
  );
  expect(terminal()?.dataset.runId).toBe("run-1");
});

test("once Claude Code has started, the page shows its terminal below the folder", () => {
  render({ name: "Dom", status: "running", folder: "/Users/me/bots", runId: "run-1" });

  expect(field().value).toBe("/Users/me/bots");
  expect(field().disabled).toBe(true);
  expect(button("Start").hasAttribute("disabled")).toBe(true);
  expect(terminal()?.dataset.runId).toBe("run-1");
});

test("when Claude stopped early, the page closes the terminal, says so and starts it again", async () => {
  render({ name: "Dom", status: "failed",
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
  render({ name: "Dom", status: "new", refused: "There is no folder at /nope." });

  expect(field().getAttribute("aria-invalid")).toBe("true");
  expect(document.querySelector('[role="alert"]')?.textContent).toBe(
    "There is no folder at /nope.",
  );
});

test("once Claude is set up, the page opens on Messages, where the chat is the page", () => {
  const page = render({ name: "Dom", status: "done", folder: "/Users/me/bots" });

  expect(page.textContent).not.toContain("Confirm a Claude Code session");
  expect(document.querySelector('[data-testid="chat"]')).not.toBeNull();
  expect(chat.props!.launcher).toBe("page");
  expect(
    page
      .querySelector('nav[aria-label="Botdesk"] a[aria-current="page"]')
      ?.textContent,
  ).toBe("Messages");
  expect(page.textContent).not.toContain("Your bots post here");
});

test("once Claude is set up, the rail switches between Messages, the feed and the news", async () => {
  const page = render({ name: "Dom", status: "done", folder: "/Users/me/bots" });
  const link = (name: string) =>
    [
      ...page.querySelectorAll<HTMLAnchorElement>(
        'nav[aria-label="Botdesk"] a',
      ),
    ].find((each) => each.textContent === name)!;

  expect(link("Messages").getAttribute("aria-current")).toBe("page");
  await act(async () => link("Feed").click());
  expect(location.pathname).toBe("/feed");
  expect(link("Feed").getAttribute("aria-current")).toBe("page");
  expect(page.textContent).toContain("Your bots post here");

  await act(async () => link("News").click());
  expect(location.pathname).toBe("/news");
  expect(link("News").getAttribute("aria-current")).toBe("page");
  expect(page.textContent).toContain("Follow a site");
  expect(page.textContent).not.toContain("Your bots post here");

  await act(async () => link("Messages").click());
  expect(location.pathname).toBe("/messages");
  expect(chat.props!.launcher).toBe("page");
});

test("before the user turns an app on, the rail has no app, and the page of one is the Apps page", async () => {
  rail.enabled = [];
  history.replaceState(null, "", "/feed");
  const page = render({ name: "Dom", status: "done", folder: "/Users/me/bots" });

  expect(
    [
      ...page.querySelectorAll('nav[aria-label="Botdesk"] a'),
    ].map((each) => each.textContent),
  ).toEqual(["Messages", "Apps"]);
  expect(page.querySelector("h1")?.textContent).toBe("Apps");
  expect(page.textContent).not.toContain("Your bots post here");
});

test("the page shows nothing until it knows whether Claude is set up", () => {
  const page = render({ status: "loading" });

  expect(page.innerHTML).toBe("");
});

test("in Botdesk's window, the page picks the folder and starts Claude in it", async () => {
  const pickFolder = inBotdesksWindow(undefined, "/Users/me/bots");
  const page = render({ name: "Dom", status: "new" });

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

test("in Botdesk's window, when Claude stopped early, the page starts it again or picks another folder from the one it used", async () => {
  const pickFolder = inBotdesksWindow("/Users/me/other");
  render({ name: "Dom", status: "failed", folder: "/Users/me/bots", runId: "run-1" });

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

test("in Botdesk's window, the chat picks a conversation's folder from the folder Claude was set up in", async () => {
  const pickFolder = inBotdesksWindow("/Users/me/bots/notes");
  render({ name: "Dom", status: "done", folder: "/Users/me/bots" });

  expect(await chat.props?.pickFolder?.()).toBe("/Users/me/bots/notes");
  expect(pickFolder).toHaveBeenLastCalledWith("/Users/me/bots");
});

test("outside Botdesk's window, the chat asks for a conversation's folder as a typed path", () => {
  render({ name: "Dom", status: "done", folder: "/Users/me/bots" });

  expect(chat.props).toBeDefined();
  expect(chat.props?.pickFolder).toBeUndefined();
});

test("on the other pages the chat is the dock, and what would open its dialog goes to the Messages page", async () => {
  history.replaceState(null, "", "/feed");
  render({ name: "Dom", status: "done", folder: "/Users/me/bots" });

  expect(chat.props!.launcher).toBe("dock");
  expect(chat.props!.open).toBe(false);
  const mounted = document.querySelector('[data-testid="chat"]');
  await act(async () => chat.props!.onOpenChange!(true));

  expect(location.pathname).toBe("/messages");
  expect(chat.props!.launcher).toBe("page");
  // The same chat, not a new one: a new one would forget the view it was asked to open with.
  expect(document.querySelector('[data-testid="chat"]')).toBe(mounted);
});

test("on the Messages page the chat is the page, beside the rail", async () => {
  history.replaceState(null, "", "/messages");
  const page = render({ name: "Dom", status: "done", folder: "/Users/me/bots" });

  expect(chat.props!.launcher).toBe("page");
  expect(chat.props!.navigation).toBe(false);
  expect(page.querySelector('nav[aria-label="Botdesk"]')).not.toBeNull();
  expect(page.querySelectorAll('[data-testid="chat"]')).toHaveLength(1);
  expect(page.textContent).not.toContain("Your bots post here");
});
