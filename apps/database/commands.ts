import { command, query } from "stelisjs/events";
import { z } from "zod";
import {
  Table,
  TableName,
  Entry,
  Field,
  FieldName,
  Row,
} from "./schema.ts";

export const MAX_ROWS = 200;

export const ListTables = query(
  "database.ListTables",
  z
    .object({})
    .describe(
      "List the tables that bots share, each with its description, key, fields and number of entries. Call this before you make a table or write SQL.",
    ),
  {
    result: z.object({
      tables: z.array(Table.extend({ entries: z.number() })),
    }),
  },
);

export const CreateTable = command(
  "database.CreateTable",
  z
    .object({
      name: TableName,
      description: z
        .string()
        .trim()
        .min(1)
        .describe("What the table holds and who fills it."),
      key: FieldName.describe(
        "The field that tells two entries apart. Its value is the same every time the same thing is found, such as a company's domain.",
      ),
      fields: z.array(Field).min(1).describe("The fields, the key among them."),
    })
    .describe(
      "Make a table: named entries with the fields you give as columns. A table is shared by every bot that uses this app. Use one that already holds this kind of thing, and add fields to it with `database.AddFields` if it lacks some.",
    ),
);

export const AddFields = command(
  "database.AddFields",
  z
    .object({
      table: TableName,
      fields: z.array(Field).min(1),
    })
    .describe(
      "Add fields to a table. The entries saved before have no value for them.",
    ),
);

export const SaveEntries = command(
  "database.SaveEntries",
  z
    .object({
      table: TableName,
      entries: z.array(Entry).min(1).max(100),
    })
    .describe(
      "Save entries to a table. Save many entries in one call, up to 100. Saving a key again updates the entry and keeps the fields you leave out. A text field takes a string, a number field a number and a boolean field true or false.",
    ),
);

export const Query = query(
  "database.Query",
  z
    .object({
      sql: z.string().trim().min(1).describe("One SQLite `select`."),
    })
    .describe(
      `Read the tables with one SQLite \`select\`. Each table has one column per field and the columns \`saved_by\`, the bot that saved the entry, and \`saved_at\`. A boolean is 1 or 0. It returns up to ${MAX_ROWS} rows, and \`truncated\` when there were more.`,
    ),
  {
    result: z.object({ rows: z.array(Row), truncated: z.boolean() }),
  },
);

export const tools = [
  ListTables,
  CreateTable,
  AddFields,
  SaveEntries,
  Query,
];
