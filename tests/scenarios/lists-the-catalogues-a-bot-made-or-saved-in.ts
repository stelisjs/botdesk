import { CatalogueCreated, EntrySaved } from "../../apps/catalogue/events.ts";
import { Query } from "../../apps/catalogue/commands.ts";
import { dispatch, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { botCataloguesSql } from "../../ui/botbook/catalogueStore.ts";
import { catalogueBot, companies, setUp, setupFolder } from "../given.ts";

const saved = (catalogue: string, key: string, bot: string) =>
  EntrySaved.create({ catalogue, key, fields: {}, bot });

export default {
  description:
    "the catalogue's lines on a bot's page list each catalogue it made or saved entries in",
  given: [
    setUp(setupFolder()),
    catalogueBot("scout", "Scout"),
    catalogueBot("hunter", "Hunter"),
    companies("scout"),
    CatalogueCreated.create({
      name: "news",
      description: "Articles.",
      key: "url",
      fields: [{ name: "url", type: "text" }],
      bot: "hunter",
    }),
    CatalogueCreated.create({
      name: "jobs",
      description: "Job ads.",
      key: "url",
      fields: [{ name: "url", type: "text" }],
      bot: "hunter",
    }),
    saved("companies", "acme", "scout"),
    saved("companies", "globex", "scout"),
    saved("companies", "initech", "hunter"),
    saved("news", "a", "scout"),
    saved("jobs", "b", "hunter"),
  ],
  when: [],
} satisfies Scenario;

export async function expectAnswers() {
  expect(
    await dispatch(Query, { sql: botCataloguesSql("scout") }),
  ).toEqual({
    rows: [
      { name: "companies", made: 1, saved: 2 },
      { name: "news", made: 0, saved: 1 },
    ],
    truncated: false,
  });
}
