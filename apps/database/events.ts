import { event } from "stelisjs/events";
import { z } from "zod";
import { TableName, Entry, Field, FieldName } from "./schema.ts";

const Bot = z.string().optional();

export const TableCreated = event(
  "database.TableCreated",
  z.object({
    name: TableName,
    description: z.string(),
    key: FieldName,
    fields: z.array(Field),
    bot: Bot,
  }),
);

export const FieldsAdded = event(
  "database.FieldsAdded",
  z.object({ table: TableName, fields: z.array(Field), bot: Bot }),
);

export const EntrySaved = event(
  "database.EntrySaved",
  z.object({
    table: TableName,
    key: z.string(),
    fields: Entry,
    bot: Bot,
  }),
);

export const streamOf = (table: string) => `table-${table}`;
