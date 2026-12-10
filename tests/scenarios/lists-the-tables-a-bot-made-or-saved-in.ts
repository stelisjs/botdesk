import { TableCreated, EntrySaved } from "../../apps/database/events.ts";
import { Query } from "../../apps/database/commands.ts";
import { dispatch, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { botTablesSql } from "../../ui/botbook/databaseStore.ts";
import { databaseBot, companies, setUp, setupFolder } from "../given.ts";

const saved = (table: string, key: string, bot: string) =>
  EntrySaved.create({ table, key, fields: {}, bot });

export default {
  description:
    "the table's lines on a bot's page list each table it made or saved entries in",
  given: [
    setUp(setupFolder()),
    databaseBot("scout", "Scout"),
    databaseBot("hunter", "Hunter"),
    companies("scout"),
    TableCreated.create({
      name: "news",
      description: "Articles.",
      key: "url",
      fields: [{ name: "url", type: "text" }],
      bot: "hunter",
    }),
    TableCreated.create({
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
    await dispatch(Query, { sql: botTablesSql("scout") }),
  ).toEqual({
    rows: [
      { name: "companies", made: 1, saved: 2 },
      { name: "news", made: 0, saved: 1 },
    ],
    truncated: false,
  });
}
