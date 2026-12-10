import type { BotToolResult } from "stelisjs";
import {
  app,
  expectEvents,
  type FakeBot,
  type Scenario,
} from "stelisjs/testing";
import { expect } from "vitest";
import {
  CreateTable,
  ListTables,
  Query,
  SaveEntries,
} from "../../apps/database/commands.ts";
import {
  TableCreated,
  EntrySaved,
} from "../../apps/database/events.ts";
import {
  ask,
  databaseBot,
  companyFields,
  directMessage,
} from "../given.ts";

const answers: Record<string, BotToolResult[]> = { scout: [], hunter: [] };

export default {
  description:
    "a bot makes a table and saves entries, and another bot reads them with Query",
  given: [
    databaseBot("scout", "Scout"),
    databaseBot("hunter", "Hunter"),
    ...directMessage("scout", "Scout"),
    ...directMessage("hunter", "Hunter"),
  ],
  when: [ask("scout", "Research the companies behind the job ads.")],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  scout: async (session) => {
    answers.scout!.push(await session.tool(ListTables, {}));
    await session.tool(CreateTable, {
      name: "companies",
      description: "Companies behind the job ads we follow. Scout fills it.",
      key: "id",
      fields: companyFields,
    });
    answers.scout!.push(
      await session.tool(SaveEntries, {
        table: "companies",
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
  expect(answers.scout![0]).toEqual({ result: { tables: [] } });
  expect(answers.scout![1]).toMatchObject({ status: "done" });
  expectEvents(TableCreated, [
    { name: "companies", key: "id", fields: companyFields, bot: "scout" },
  ]);
  expectEvents(EntrySaved, [
    { table: "companies", key: "acme", bot: "scout" },
    { table: "companies", key: "globex", bot: "scout" },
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
