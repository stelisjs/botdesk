import type { BotToolResult } from "stelisjs";
import {
  app,
  expectEvents,
  type FakeBot,
  type Scenario,
} from "stelisjs/testing";
import { expect } from "vitest";
import {
  CreateCatalogue,
  ListCatalogues,
  Query,
  SaveEntries,
} from "../../apps/catalogue/commands.ts";
import {
  CatalogueCreated,
  EntrySaved,
} from "../../apps/catalogue/events.ts";
import {
  ask,
  catalogueBot,
  companyFields,
  directMessage,
} from "../given.ts";

const answers: Record<string, BotToolResult[]> = { scout: [], hunter: [] };

export default {
  description:
    "a bot makes a catalogue and saves entries, and another bot reads them with Query",
  given: [
    catalogueBot("scout", "Scout"),
    catalogueBot("hunter", "Hunter"),
    ...directMessage("scout", "Scout"),
    ...directMessage("hunter", "Hunter"),
  ],
  when: [ask("scout", "Research the companies behind the job ads.")],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  scout: async (session) => {
    answers.scout!.push(await session.tool(ListCatalogues, {}));
    await session.tool(CreateCatalogue, {
      name: "companies",
      description: "Companies behind the job ads we follow. Scout fills it.",
      key: "id",
      fields: companyFields,
    });
    answers.scout!.push(
      await session.tool(SaveEntries, {
        catalogue: "companies",
        entries: [
          {
            id: "acme",
            name: "Acme",
            location: "Zagreb",
            website: "acme.com",
          },
          {
            id: "globex",
            name: "Globex",
            location: "Berlin",
            website: "globex.com",
          },
        ],
      }),
    );
  },
  hunter: async (session) => {
    answers.hunter!.push(
      await session.tool(Query, {
        sql: "select name, website from companies where location = 'Zagreb';",
      }),
    );
  },
};

export async function expectAnswers() {
  await app().settled();
  expect(answers.scout![0]).toEqual({ result: { catalogues: [] } });
  expect(answers.scout![1]).toMatchObject({ status: "done" });
  expectEvents(CatalogueCreated, [
    { name: "companies", key: "id", fields: companyFields, bot: "scout" },
  ]);
  expectEvents(EntrySaved, [
    { catalogue: "companies", key: "acme", bot: "scout" },
    { catalogue: "companies", key: "globex", bot: "scout" },
  ]);

  await app().send(ask("hunter", "Find jobs in Zagreb."));
  await app().settled();
  expect(answers.hunter).toEqual([
    {
      result: {
        rows: [{ name: "Acme", website: "acme.com" }],
        truncated: false,
      },
    },
  ]);
}
