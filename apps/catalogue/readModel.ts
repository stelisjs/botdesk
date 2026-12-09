import { defineReadModel } from "stelisjs/read-model/sqlite";
import { CatalogueCreated, EntrySaved, FieldsAdded } from "./events.ts";

export const catalogueDb = defineReadModel({
  file: "apps/catalogue/catalogue.db",
  events: [CatalogueCreated, FieldsAdded, EntrySaved],
  schema: `
    create table catalogues (
      name text primary key, description text not null, key text not null,
      created_by text, created_at text not null
    );
    create table fields (
      catalogue text not null, name text not null, type text not null,
      description text, position integer not null,
      primary key (catalogue, name)
    );
    create table entries (
      catalogue text not null, key text not null, data text not null,
      saved_by text, saved_at text not null,
      primary key (catalogue, key)
    );
  `,
  // Stelis rebuilds the file when the source of `apply` changes, so the SQL
  // of the views stays in here rather than in a helper it calls.
  apply(event, db) {
    const insertFields = (
      catalogue: string,
      fields: { name: string; type: string; description?: string }[],
    ) => {
      for (const { name, type, description } of fields) {
        db.query(
          `insert into fields (catalogue, name, type, description, position)
           values (?, ?, ?, ?,
             (select coalesce(max(position) + 1, 0) from fields where catalogue = ?))`,
          [catalogue, name, type, description ?? null, catalogue],
        );
      }
    };
    const createView = (catalogue: string) => {
      const fields = db.query<{ name: string }>(
        "select name from fields where catalogue = ? order by position",
        [catalogue],
      );
      const columns = fields.map(
        ({ name }) => `json_extract(data, '$.${name}') as "${name}"`,
      );
      db.query(`drop view if exists "${catalogue}"`);
      db.query(
        `create view "${catalogue}" as
         select ${[...columns, "saved_by", "saved_at"].join(", ")}
         from entries where catalogue = '${catalogue}'`,
      );
    };
    if (CatalogueCreated.is(event)) {
      const { name, description, key, fields, bot } = event.payload;
      db.query(
        `insert into catalogues (name, description, key, created_by, created_at)
         values (?, ?, ?, ?, ?)`,
        [name, description, key, bot ?? null, event.timestamp.toISOString()],
      );
      insertFields(name, fields);
      createView(name);
    } else if (FieldsAdded.is(event)) {
      const { catalogue, fields } = event.payload;
      insertFields(catalogue, fields);
      createView(catalogue);
    } else if (EntrySaved.is(event)) {
      const { catalogue, key, fields, bot } = event.payload;
      db.query(
        `insert into entries (catalogue, key, data, saved_by, saved_at)
         values (?, ?, json(?), ?, ?)
         on conflict (catalogue, key) do update set
           data = json_patch(data, excluded.data),
           saved_by = excluded.saved_by,
           saved_at = excluded.saved_at`,
        [
          catalogue,
          key,
          JSON.stringify(fields),
          bot ?? null,
          event.timestamp.toISOString(),
        ],
      );
    }
  },
});
