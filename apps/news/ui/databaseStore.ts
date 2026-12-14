import {
  defineUiHandler,
  eventUnion,
  uiCommand,
  uiEvent,
} from "stelisjs/events";
import { createStore } from "stelisjs/react";
import { z } from "zod";
import { Query } from "../database/commands.ts";
import {
  TableCreated,
  EntrySaved,
  FieldsAdded,
} from "../database/events.ts";
import {
  reduceTables,
  type TableEvent,
} from "../database/projection.ts";
import { Row, type Table } from "../database/schema.ts";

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

export const EntriesRefused = uiEvent(
  "EntriesRefused",
  z.object({ reason: z.string() }),
);

const quoted = (name: string) => `"${name.replaceAll('"', '""')}"`;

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

export interface DatabasePage {
  /** Undefined until the page has the `tables` snapshot. */
  tables?: Record<string, Table>;
  /** How many `EntrySaved` and `FieldsAdded` each table has had. */
  changes: Record<string, number>;
  /** The entries last read of each table. */
  entries: Record<string, Entries>;
  refused?: string;
}

export const DatabasePageEvent = eventUnion(
  TableCreated,
  FieldsAdded,
  EntrySaved,
  EntriesRead,
  EntriesRefused,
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
  commands: { LoadEntries },
  handlers: [loadEntries],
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
