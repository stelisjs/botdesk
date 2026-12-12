import { definePlugin } from "stelisjs";
import {
  AddFields,
  CreateTable,
  ListTables,
  Query,
  SaveEntries,
  tools,
} from "./commands.ts";
import { TableCreated, EntrySaved, FieldsAdded } from "./events.ts";
import addFields from "./handlers/addFields.ts";
import createTable from "./handlers/createTable.ts";
import { listTables, query } from "./handlers/queries.ts";
import saveEntries from "./handlers/saveEntries.ts";
import { tables } from "./projection.ts";
import { databaseDb } from "./readModel.ts";

export const table = definePlugin({
  name: "database",
  description: "Tables that bots share and fill",
  events: { TableCreated, FieldsAdded, EntrySaved },
  commands: { ListTables, CreateTable, AddFields, SaveEntries, Query },
  handlers: [createTable, addFields, saveEntries, listTables, query],
  botTriggers: [
    {
      event: EntrySaved,
      description:
        "An entry was saved to a table, a new one or new values for one already there. `where` takes `table`, the table's name. The message gives a time. Read what was saved since with `database.Query`: `select * from <table> where saved_at >= '<the time>'`.",
    },
  ],
  cacheProjections: [tables],
  readModels: { databaseDb },
  mcp: { tools },
});
