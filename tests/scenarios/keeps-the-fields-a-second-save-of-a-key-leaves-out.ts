import { app, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { Query, SaveEntries } from "../../apps/catalogue/commands.ts";
import { companies } from "../given.ts";

export default {
  description: "saving a key again keeps the fields the second save left out",
  given: [companies("scout")],
  when: [
    SaveEntries.create({
      catalogue: "companies",
      entries: [
        { id: "acme", name: "Acme", location: "Zagreb", website: "acme.com" },
      ],
    }),
    SaveEntries.create({
      catalogue: "companies",
      entries: [{ id: "acme", location: "Split", website: null }],
    }),
  ],
} satisfies Scenario;

export async function expectAnswers() {
  const { rows } = await app().query(
    Query.create({ sql: "select id, name, location, website from companies" }),
  );
  expect(rows).toEqual([
    { id: "acme", name: "Acme", location: "Split", website: null },
  ]);
}
