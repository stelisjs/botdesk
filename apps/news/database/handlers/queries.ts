import { defineHandler } from "stelisjs";
import { ListTables, MAX_ROWS, Query } from "../commands.ts";
import { tables } from "../projection.ts";
import { databaseDb } from "../readModel.ts";

export const listTables = defineHandler({
  trigger: ListTables,
  handler: async (_, { getState, readModel }) => {
    const db = await readModel(databaseDb);
    const counts = new Map(
      db
        .query<{ table_name: string; entries: number }>(
          "select table_name, count(*) as entries from entries group by table_name",
        )
        .map(({ table_name, entries }) => [table_name, Number(entries)]),
    );
    const listed = Object.values((await getState(tables)).tables);
    return {
      tables: listed.map((table) => ({
        ...table,
        entries: counts.get(table.name) ?? 0,
      })),
    };
  },
});

const reasonOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

export const query = defineHandler({
  trigger: Query,
  handler: async ({ payload }, { readModel }) => {
    const db = await readModel(databaseDb);
    const sql = payload.sql.trim().replace(/;\s*$/, "");
    let rows: Record<string, unknown>[];
    try {
      rows = db.query(`select * from (${sql}) limit ${MAX_ROWS + 1}`);
    } catch (error) {
      throw new Error(
        `SQLite refused the query: ${reasonOf(error)}. Send one select.`,
      );
    }
    return {
      rows: rows.slice(0, MAX_ROWS),
      truncated: rows.length > MAX_ROWS,
    };
  },
});
