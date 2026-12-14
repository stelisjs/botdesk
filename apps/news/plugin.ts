import { definePlugin } from "stelisjs";
import { PublishArticles, tools } from "./commands.ts";
import {
  AddFields,
  CreateTable,
  ListTables,
  Query,
  SaveEntries,
  tools as tableTools,
} from "./database/commands.ts";
import { EntrySaved, FieldsAdded, TableCreated } from "./database/events.ts";
import addFields from "./database/handlers/addFields.ts";
import createTable from "./database/handlers/createTable.ts";
import { listTables, query } from "./database/handlers/queries.ts";
import saveEntries from "./database/handlers/saveEntries.ts";
import { tables } from "./database/projection.ts";
import { databaseDb } from "./database/readModel.ts";
import { EditionPublished } from "./events.ts";
import publishArticles from "./handlers/publishArticles.ts";
import { frontPage } from "./projection.ts";

export const news = definePlugin({
  name: "news",
  description:
    "A front page of articles that bots publish, and the tables they keep for it",
  events: { EditionPublished, TableCreated, FieldsAdded, EntrySaved },
  commands: {
    PublishArticles,
    ListTables,
    CreateTable,
    AddFields,
    SaveEntries,
    Query,
  },
  handlers: [
    publishArticles,
    createTable,
    addFields,
    saveEntries,
    listTables,
    query,
  ],
  botTriggers: [
    {
      event: EntrySaved,
      description:
        "An entry was saved to a table, a new one or new values for one already there. `where` takes `table`, the table's name. The message gives a time. Read what was saved since with `news.Query`: `select * from <table> where saved_at >= '<the time>'`.",
    },
  ],
  cacheProjections: [frontPage, tables],
  readModels: { databaseDb },
  mcp: { tools: [...tools, ...tableTools] },
});
