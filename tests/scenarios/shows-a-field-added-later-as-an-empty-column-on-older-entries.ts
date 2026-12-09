import { app, expectEvents, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import {
  AddFields,
  Query,
  SaveEntries,
} from "../../apps/catalogue/commands.ts";
import { EntrySaved, FieldsAdded } from "../../apps/catalogue/events.ts";
import { catalogues } from "../../apps/catalogue/projection.ts";
import { companies, companyFields } from "../given.ts";

export default {
  description: "a field added later is a column that is empty on older entries",
  given: [
    companies("scout"),
    EntrySaved.create({
      catalogue: "companies",
      key: "acme",
      fields: { id: "acme", name: "Acme" },
      bot: "scout",
    }),
  ],
  when: [
    AddFields.create({
      catalogue: "companies",
      fields: [{ name: "applied", type: "boolean" }],
    }),
    SaveEntries.create({
      catalogue: "companies",
      entries: [{ id: "globex", name: "Globex", applied: true }],
    }),
  ],
  expectProjection: [
    catalogues,
    {
      catalogues: {
        companies: {
          key: "id",
          fields: [...companyFields, { name: "applied", type: "boolean" }],
        },
      },
    },
  ],
} satisfies Scenario;

export async function expectAnswers() {
  expectEvents(FieldsAdded, [{ catalogue: "companies" }]);
  const { rows } = await app().query(
    Query.create({ sql: "select * from companies order by id" }),
  );
  expect(rows).toEqual([
    {
      id: "acme",
      name: "Acme",
      location: null,
      website: null,
      applied: null,
      saved_by: "scout",
      saved_at: expect.any(String),
    },
    {
      id: "globex",
      name: "Globex",
      location: null,
      website: null,
      applied: 1,
      saved_by: null,
      saved_at: expect.any(String),
    },
  ]);
}
