import { defineReadModel } from "stelisjs/read-model/sqlite";
import { TableCreated, EntrySaved, FieldsAdded } from "./events.ts";

export const databaseDb = defineReadModel({
  file: "apps/database/database.db",
  events: [TableCreated, FieldsAdded, EntrySaved],
  schema: `
    create table tables (
      name text primary key, description text not null, key text not null,
      created_by text, created_at text not null
    );
    create table fields (
      table_name text not null, name text not null, type text not null,
      description text, position integer not null,
      primary key (table_name, name)
    );
    create table entries (
      table_name text not null, key text not null, data text not null,
      saved_by text, saved_at text not null,
      primary key (table_name, key)
    );
  `,
  // Stelis rebuilds the file when the source of `apply` changes, so the SQL
  // of the views stays in here rather than in a helper it calls.
  apply(event, db) {
    const insertFields = (
      table: string,
      fields: { name: string; type: string; description?: string }[],
    ) => {
      for (const { name, type, description } of fields) {
        db.query(
          `insert into fields (table_name, name, type, description, position)
           values (?, ?, ?, ?,
             (select coalesce(max(position) + 1, 0) from fields where table_name = ?))`,
          [table, name, type, description ?? null, table],
        );
      }
    };
    const createView = (table: string) => {
      const fields = db.query<{ name: string }>(
        "select name from fields where table_name = ? order by position",
        [table],
      );
      const columns = fields.map(
        ({ name }) => `json_extract(data, '$.${name}') as "${name}"`,
      );
      db.query(`drop view if exists "${table}"`);
      db.query(
        `create view "${table}" as
         select ${[...columns, "saved_by", "saved_at"].join(", ")}
         from entries where table_name = '${table}'`,
      );
    };
    if (TableCreated.is(event)) {
      const { name, description, key, fields, bot } = event.payload;
      db.query(
        `insert into tables (name, description, key, created_by, created_at)
         values (?, ?, ?, ?, ?)`,
        [name, description, key, bot ?? null, event.timestamp.toISOString()],
      );
      insertFields(name, fields);
      createView(name);
    } else if (FieldsAdded.is(event)) {
      const { table, fields } = event.payload;
      insertFields(table, fields);
      createView(table);
    } else if (EntrySaved.is(event)) {
      const { table, key, fields, bot } = event.payload;
      db.query(
        `insert into entries (table_name, key, data, saved_by, saved_at)
         values (?, ?, json(?), ?, ?)
         on conflict (table_name, key) do update set
           data = json_patch(data, excluded.data),
           saved_by = excluded.saved_by,
           saved_at = excluded.saved_at`,
        [
          table,
          key,
          JSON.stringify(fields),
          bot ?? null,
          event.timestamp.toISOString(),
        ],
      );
    }
  },
});
