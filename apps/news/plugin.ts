import { definePlugin } from "stelisjs";
import {
  AddSource,
  ChangeSource,
  CheckSource,
  ListSources,
  MakeBots,
  PublishArticles,
  RemoveSource,
  tools,
} from "./commands.ts";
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
import {
  BotMade,
  EditionPublished,
  SourceAdded,
  SourceChanged,
  SourceRemoved,
} from "./events.ts";
import makeBots from "./handlers/makeBots.ts";
import publishArticles from "./handlers/publishArticles.ts";
import {
  addSource,
  changeSource,
  checkSource,
  listSources,
  removeSource,
} from "./handlers/sources.ts";
import {
  checkNewSource,
  makeBotsWhenEnabled,
  publishFound,
} from "./process-managers/bots.ts";
import { newsPage } from "./projection.ts";

export const news = definePlugin({
  name: "news",
  description:
    "The sites you follow: one bot reads them, another publishes their news without the clickbait",
  events: {
    SourceAdded,
    SourceChanged,
    SourceRemoved,
    EditionPublished,
    BotMade,
    TableCreated,
    FieldsAdded,
    EntrySaved,
  },
  commands: {
    AddSource,
    ChangeSource,
    RemoveSource,
    CheckSource,
    MakeBots,
    ListSources,
    PublishArticles,
    ListTables,
    CreateTable,
    AddFields,
    SaveEntries,
    Query,
  },
  handlers: [
    addSource,
    changeSource,
    removeSource,
    checkSource,
    listSources,
    makeBots,
    publishArticles,
    createTable,
    addFields,
    saveEntries,
    listTables,
    query,
  ],
  processManagers: { makeBotsWhenEnabled, checkNewSource, publishFound },
  botTriggers: [
    {
      event: EntrySaved,
      description:
        "An entry was saved to a table, a new one or new values for one already there. `where` takes `table`, the table's name. The message gives a time. Read what was saved since with `news.Query`: `select * from <table> where saved_at >= '<the time>'`.",
    },
  ],
  cacheProjections: [newsPage, tables],
  readModels: { databaseDb },
  mcp: { tools: [...tools, ...tableTools] },
});
