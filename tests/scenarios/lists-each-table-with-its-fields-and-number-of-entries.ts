import type { BotToolResult } from "stelisjs";
import { app, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import {
  ListTables,
  SaveEntries,
} from "../../apps/news/database/commands.ts";
import { TableCreated } from "../../apps/news/database/events.ts";
import {
  ask,
  newsBot,
  companies,
  companyFields,
  directMessage,
} from "../given.ts";

const listed: BotToolResult[] = [];

const newsFields = [
  { name: "url", type: "text" as const },
  { name: "title", type: "text" as const, description: "As the site writes it." },
];

export default {
  description: "ListTables gives each table's fields and number of entries",
  given: [
    newsBot("hunter", "Hunter"),
    ...directMessage("hunter", "Hunter"),
    companies("scout"),
    TableCreated.create({
      name: "news",
      description: "Articles on event sourcing.",
      key: "url",
      fields: newsFields,
    }),
  ],
  when: [
    SaveEntries.create({
      table: "companies",
      entries: [
        { id: "acme", name: "Acme" },
        { id: "globex", name: "Globex" },
        { id: "acme", location: "Zagreb" },
      ],
    }),
    ask("hunter", "Which lists do we keep?"),
  ],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  hunter: async (session) => {
    listed.push(await session.tool(ListTables, {}));
  },
};

export async function expectAnswers() {
  await app().settled();
  expect(listed).toEqual([
    {
      result: {
        tables: [
          {
            name: "companies",
            description: "Companies behind the job ads we follow.",
            key: "id",
            fields: companyFields,
            entries: 2,
          },
          {
            name: "news",
            description: "Articles on event sourcing.",
            key: "url",
            fields: newsFields,
            entries: 0,
          },
        ],
      },
    },
  ]);
}
