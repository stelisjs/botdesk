import {
  ChannelOpened,
  DynamicBotCreated,
  RunAgentSession,
  SendChannelMessage,
  ThreadDirectorySet,
} from "stelisjs/events";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { app } from "stelisjs/testing";
import { CatalogueCreated } from "../apps/catalogue/events.ts";
import type { Field } from "../apps/catalogue/schema.ts";
import { ClaudeSetUp } from "../events/events.ts";

export const bot = (id: string, name: string, plugins: string[] = []) =>
  DynamicBotCreated.create({
    id,
    name,
    template: "claude",
    config: { model: "sonnet", effort: "low" },
    plugins,
  });

/** A bot with **catalogue** ticked in its form. */
export const catalogueBot = (id: string, name: string) =>
  bot(id, name, ["catalogue"]);

/** The bot's direct message with the user, working in the tests' folder. */
export const directMessage = (id: string, name: string) => [
  ChannelOpened.create({
    channelId: `${id}-dm`,
    name,
    bots: [{ bot: id, notify: "all" }],
    direct: true,
  }),
  ThreadDirectorySet.create({ channelId: `${id}-dm`, cwd: folder }),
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
  CatalogueCreated.create({
    name: "companies",
    description: "Companies behind the job ads we follow.",
    key: "id",
    fields: companyFields,
    bot,
  });

export const folder = import.meta.dirname;

export const file = import.meta.filename;

export const sessions = () =>
  app().log.flatMap((entry) =>
    RunAgentSession.is(entry) ? [entry.payload] : [],
  );

/** A new empty folder for the setup, which Botbook makes the bots' folders in. */
export const setupFolder = () => mkdtempSync(join(tmpdir(), "botbook-"));

export const setUp = (folder: string) => ClaudeSetUp.create({ folder });
