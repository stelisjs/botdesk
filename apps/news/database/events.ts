import { event } from "stelisjs/events";
import { z } from "zod";
import { TableName, Entry, Field, FieldName } from "./schema.ts";

const Bot = z.string().optional();

export const TableCreated = event(
  "news.TableCreated",
  z.object({
    name: TableName,
    description: z.string(),
    key: FieldName,
    fields: z.array(Field),
    bot: Bot,
  }),
);

export const FieldsAdded = event(
  "news.FieldsAdded",
  z.object({ table: TableName, fields: z.array(Field), bot: Bot }),
);

export const EntrySaved = event(
  "news.EntrySaved",
  z.object({
    table: TableName,
    key: z.string(),
    fields: Entry,
    bot: Bot,
  }),
);

export const streamOf = (table: string) => `table-${table}`;
