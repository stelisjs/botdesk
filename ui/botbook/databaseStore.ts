import {
  defineUiHandler,
  eventUnion,
  uiCommand,
  uiEvent,
} from "stelisjs/events";
import { createStore } from "stelisjs/react";
import { z } from "zod";
import { Query } from "../../apps/database/commands.ts";
import {
  TableCreated,
  EntrySaved,
  FieldsAdded,
} from "../../apps/database/events.ts";
import {
  reduceTables,
  type TableEvent,
} from "../../apps/database/projection.ts";
import { Row, type Table } from "../../apps/database/schema.ts";

export const LoadEntries = uiCommand(
  "LoadEntries",
  z.object({ table: z.string().min(1) }),
);

const Entries = z.object({
  table: z.string(),
  rows: z.array(Row),
  count: z.number(),
  truncated: z.boolean(),
});
export type Entries = z.infer<typeof Entries>;

export const EntriesRead = uiEvent("EntriesRead", Entries);

export const LoadBotTables = uiCommand(
  "LoadBotTables",
  z.object({ bot: z.string().min(1) }),
);

/** A table the bot made or saved entries in. */
const BotTable = z.object({
  name: z.string(),
  made: z.boolean(),
  /** How many of its entries the bot saved last. */
  saved: z.number(),
});
export type BotTable = z.infer<typeof BotTable>;

export const BotTablesRead = uiEvent(
  "BotTablesRead",
  z.object({ bot: z.string(), tables: z.array(BotTable) }),
);

export const EntriesRefused = uiEvent(
  "EntriesRefused",
  z.object({ reason: z.string() }),
);

const quoted = (name: string) => `"${name.replaceAll('"', '""')}"`;

const text = (value: string) => `'${value.replaceAll("'", "''")}'`;

export const loadEntries = defineUiHandler({
  trigger: LoadEntries,
  handler: async ({ payload: { table } }, { query, emit }) => {
    const view = quoted(table);
    const counted = await query(
      Query.create({ sql: `select count(*) as count from ${view}` }),
    );
    const { rows, truncated } = await query(
      Query.create({ sql: `select * from ${view} order by saved_at desc` }),
    );
    const count = Number(counted.rows[0]?.["count"] ?? rows.length);
    await emit(EntriesRead.create({ table, rows, count, truncated }));
  },
});

/** The tables the bot made or saved entries in, with how many of their entries it saved last. */
export function botTablesSql(bot: string) {
  const id = text(bot);
  return `select name, created_by is ${id} as made,
      (select count(*) from entries
       where table_name = tables.name and saved_by is ${id}) as saved
    from tables
    where created_by is ${id}
      or exists (select 1 from entries
                 where table_name = tables.name and saved_by is ${id})
    order by name`;
}

export const loadBotTables = defineUiHandler({
  trigger: LoadBotTables,
  handler: async ({ payload: { bot } }, { query, emit }) => {
    const { rows } = await query(Query.create({ sql: botTablesSql(bot) }));
    const tables = rows.map((row) => ({
      name: String(row["name"]),
      made: Boolean(row["made"]),
      saved: Number(row["saved"]),
    }));
    await emit(BotTablesRead.create({ bot, tables }));
  },
});

export interface DatabasePage {
  /** Undefined until the page has the `tables` snapshot. */
  tables?: Record<string, Table>;
  /** How many `EntrySaved` and `FieldsAdded` each table has had. */
  changes: Record<string, number>;
  /** The entries last read of each table. */
  entries: Record<string, Entries>;
  /** The tables each bot made or saved in, as last read. */
  byBot?: Record<string, BotTable[]>;
  refused?: string;
}

export const DatabasePageEvent = eventUnion(
  TableCreated,
  FieldsAdded,
  EntrySaved,
  EntriesRead,
  EntriesRefused,
  BotTablesRead,
);
type DatabasePageEvent = z.infer<typeof DatabasePageEvent>;

const changed = (page: DatabasePage, table: string): DatabasePage => ({
  ...page,
  changes: {
    ...page.changes,
    [table]: (page.changes[table] ?? 0) + 1,
  },
});

const foldTables = (page: DatabasePage, event: TableEvent) =>
  reduceTables({ tables: page.tables ?? {} }, event).tables;

export function reduceDatabasePage(
  page: DatabasePage,
  event: DatabasePageEvent,
): DatabasePage {
  switch (event.type) {
    case EntriesRead.name: {
      const { refused: _, ...rest } = page;
      return {
        ...rest,
        entries: { ...page.entries, [event.payload.table]: event.payload },
      };
    }
    case BotTablesRead.name:
      return {
        ...page,
        byBot: { ...page.byBot, [event.payload.bot]: event.payload.tables },
      };
    case EntriesRefused.name:
      return { ...page, refused: event.payload.reason };
    case EntrySaved.name:
      return changed(page, event.payload.table);
    case TableCreated.name:
      return { ...page, tables: foldTables(page, event) };
    case FieldsAdded.name:
      return changed(
        { ...page, tables: foldTables(page, event) },
        event.payload.table,
      );
  }
}

export const databaseStore = createStore({
  commands: { LoadEntries, LoadBotTables },
  handlers: [loadEntries, loadBotTables],
  events: DatabasePageEvent,
  initial: { changes: {}, entries: {} } as DatabasePage,
  reduce: reduceDatabasePage,
  snapshot: "tables",
  failed: EntriesRefused,
});

export const {
  StoreProvider: DatabaseProvider,
  useStore: useDatabase,
  useCommands: useDatabaseCommands,
} = databaseStore;

/** Changes with every table event, so a view of the tables knows to read them again. */
export const tablesVersion = (page: DatabasePage) =>
  Object.keys(page.tables ?? {}).length +
  Object.values(page.changes).reduce((sum, count) => sum + count, 0);
