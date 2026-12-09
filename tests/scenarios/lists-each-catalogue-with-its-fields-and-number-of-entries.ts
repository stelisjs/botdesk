import type { BotToolResult } from "stelisjs";
import { app, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import {
  ListCatalogues,
  SaveEntries,
} from "../../apps/catalogue/commands.ts";
import { CatalogueCreated } from "../../apps/catalogue/events.ts";
import {
  ask,
  catalogueBot,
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
  description: "ListCatalogues gives each catalogue's fields and number of entries",
  given: [
    catalogueBot("hunter", "Hunter"),
    ...directMessage("hunter", "Hunter"),
    companies("scout"),
    CatalogueCreated.create({
      name: "news",
      description: "Articles on event sourcing.",
      key: "url",
      fields: newsFields,
    }),
  ],
  when: [
    SaveEntries.create({
      catalogue: "companies",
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
    listed.push(await session.tool(ListCatalogues, {}));
  },
};

export async function expectAnswers() {
  await app().settled();
  expect(listed).toEqual([
    {
      result: {
        catalogues: [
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
