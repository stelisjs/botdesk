import { app, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { Query, SaveEntries } from "../../apps/news/database/commands.ts";
import { companies } from "../given.ts";

export default {
  description: "Query refuses a statement that is not a select",
  given: [companies("scout")],
  when: [
    SaveEntries.create({
      table: "companies",
      entries: [{ id: "acme", name: "Acme" }],
    }),
  ],
} satisfies Scenario;

const count = async () =>
  (
    await app().query(
      Query.create({ sql: "select count(*) as entries from companies" }),
    )
  ).rows;

export async function expectAnswers() {
  await expect(
    app().query(Query.create({ sql: "delete from entries" })),
  ).rejects.toThrow(
    'SQLite refused the query: near "delete": syntax error. Send one select.',
  );
  await expect(
    app().query(Query.create({ sql: "select 1; drop view companies" })),
  ).rejects.toThrow(/SQLite refused the query/);
  expect(await count()).toEqual([{ entries: 1 }]);
}
