import { app, expectEvents, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { Query, SaveEntries } from "../../apps/catalogue/commands.ts";
import { EntrySaved } from "../../apps/catalogue/events.ts";
import { companies } from "../given.ts";

export default {
  description:
    "SaveEntries refuses a call with one entry that has an unknown field, and saves none of them",
  given: [companies("scout")],
  when: [
    SaveEntries.create({
      catalogue: "companies",
      entries: [
        { id: "acme", name: "Acme" },
        { id: "globex", name: "Globex", size: 120 },
      ],
    }),
  ],
  rejected:
    'Nothing was saved. Entry 2 (id "globex") is wrong: companies has no field size. Its fields are: id (text), name (text), location (text), website (text). Add the field with catalogue.AddFields first.',
} satisfies Scenario;

export async function expectAnswers() {
  expectEvents(EntrySaved, []);
  const { rows } = await app().query(
    Query.create({ sql: "select count(*) as entries from companies" }),
  );
  expect(rows).toEqual([{ entries: 0 }]);
}
