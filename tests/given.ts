import {
  BotCreated,
  ChannelOpened,
  RunAgentSession,
  SendChannelMessage,
} from "stelisjs/events";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { app } from "stelisjs/testing";
import { TableCreated } from "../apps/news/database/events.ts";
import type { Role } from "../apps/news/bots.ts";
import { BotMade, SourceAdded } from "../apps/news/events.ts";
import { siteOf, sourceId, type Layout } from "../apps/news/sources.ts";
import type { Field } from "../apps/news/database/schema.ts";
import { ClaudeSetUp, UserNamed } from "../events/events.ts";

export const botWithoutFolder = (
  id: string,
  name: string,
  plugins: string[] = [],
) =>
  BotCreated.create({
    id,
    name,
    template: "claude",
    config: { model: "sonnet", effort: "low" },
    plugins,
  });

/** A bot working in the tests' folder. */
export const bot = (id: string, name: string, plugins: string[] = []) =>
  BotCreated.create({ ...botWithoutFolder(id, name, plugins).payload, folder });

/** A bot with **news** ticked in its form, which gives it the tables too. */
export const newsBot = (id: string, name: string) =>
  bot(id, name, ["news"]);

/** The bot's direct message with the user. */
export const directMessage = (id: string, name: string) => [
  ChannelOpened.create({
    channelId: `${id}-dm`,
    name,
    bots: [{ bot: id, notify: "all" }],
    direct: true,
  }),
];

export const ask = (id: string, content: string) =>
  SendChannelMessage.create({ channelId: `${id}-dm`, content });

const text = (name: string): Field => ({ name, type: "text" });

export const companyFields: Field[] = [
  text("id"),
  text("name"),
  text("location"),
  text("website"),
];

export const companies = (bot?: string) =>
  TableCreated.create({
    name: "companies",
    description: "Companies behind the job ads we follow.",
    key: "id",
    fields: companyFields,
    bot,
  });

/** A site the user follows on the News page. `https://example.com` has the id `example-com`. */
export const source = (
  url = "https://example.com",
  layout: Layout = "front-page",
  name = siteOf(url),
) => SourceAdded.create({ id: sourceId(url), name, url, layout });

/** The bot the news app made for `role`, with its direct message. */
export const madeBot = (role: Role, id: string, name: string) => [
  newsBot(id, name),
  ...directMessage(id, name),
  BotMade.create({ role, bot: id }),
];

export const folder = import.meta.dirname;

export const file = import.meta.filename;

export const sessions = () =>
  app().log.flatMap((entry) =>
    RunAgentSession.is(entry) ? [entry.payload] : [],
  );

/** A new empty folder for the setup, which Botdesk makes the bots' folders in. */
export const setupFolder = () => mkdtempSync(join(tmpdir(), "botdesk-"));

export const setUp = (folder: string) => ClaudeSetUp.create({ folder });

/** What the user told the setup the bots should call them. */
export const named = (name: string) => UserNamed.create({ name });

/** Puts servers and skills in the library of the setup's folder `root`. */
export function library(
  root: string,
  {
    servers = {},
    skills = {},
  }: {
    servers?: Record<string, Record<string, unknown>>;
    /** Each skill's SKILL.md. */
    skills?: Record<string, string>;
  },
) {
  mkdirSync(join(root, ".botdesk"), { recursive: true });
  writeFileSync(
    join(root, ".botdesk", "mcp.json"),
    JSON.stringify({ mcpServers: servers }),
  );
  for (const [name, text] of Object.entries(skills)) {
    mkdirSync(join(root, ".botdesk", "skills", name), { recursive: true });
    writeFileSync(join(root, ".botdesk", "skills", name, "SKILL.md"), text);
  }
}

export const playwright = {
  description: "Drives a browser",
  command: "npx",
  args: ["@playwright/mcp@latest", "--headless"],
};

export const github = { type: "http", url: "https://api.example.com/mcp" };

export const skill = (name: string, description: string) =>
  `---\nname: ${name}\ndescription: ${description}\n---\n\nDo ${name} things.\n`;

/** The `mcpServers` of the bot folder's `.mcp.json`, or `undefined` without one. */
export const serversIn = (folder: string) =>
  existsSync(join(folder, ".mcp.json"))
    ? (JSON.parse(readFileSync(join(folder, ".mcp.json"), "utf8")) as {
        mcpServers: Record<string, unknown>;
      }).mcpServers
    : undefined;

/** The skills in the bot folder's `.claude/skills/`. */
export const skillsIn = (folder: string) =>
  existsSync(join(folder, ".claude", "skills"))
    ? readdirSync(join(folder, ".claude", "skills")).sort()
    : [];
