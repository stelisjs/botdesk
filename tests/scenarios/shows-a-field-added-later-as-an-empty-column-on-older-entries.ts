import { app, expectEvents, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import {
  AddFields,
  Query,
  SaveEntries,
} from "../../apps/news/database/commands.ts";
import { EntrySaved, FieldsAdded } from "../../apps/news/database/events.ts";
import { tables } from "../../apps/news/database/projection.ts";
import { companies, companyFields } from "../given.ts";

export default {
  description: "a field added later is a column that is empty on older entries",
  given: [
    companies("scout"),
    EntrySaved.create({
      table: "companies",
      key: "acme",
      fields: { id: "acme", name: "Acme" },
      bot: "scout",
    }),
  ],
  when: [
    AddFields.create({
      table: "companies",
      fields: [{ name: "applied", type: "boolean" }],
    }),
    SaveEntries.create({
      table: "companies",
      entries: [{ id: "globex", name: "Globex", applied: true }],
    }),
  ],
  expectProjection: [
    tables,
    {
      tables: {
        companies: {
          key: "id",
          fields: [...companyFields, { name: "applied", type: "boolean" }],
        },
      },
    },
  ],
} satisfies Scenario;

export async function expectAnswers() {
  expectEvents(FieldsAdded, [{ table: "companies" }]);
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
