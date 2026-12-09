import { defineHandler } from "stelisjs";
import { ListCatalogues, MAX_ROWS, Query } from "../commands.ts";
import { catalogues } from "../projection.ts";
import { catalogueDb } from "../readModel.ts";

export const listCatalogues = defineHandler({
  trigger: ListCatalogues,
  handler: async (_, { getState, readModel }) => {
    const db = await readModel(catalogueDb);
    const counts = new Map(
      db
        .query<{ catalogue: string; entries: number }>(
          "select catalogue, count(*) as entries from entries group by catalogue",
        )
        .map(({ catalogue, entries }) => [catalogue, Number(entries)]),
    );
    const listed = Object.values((await getState(catalogues)).catalogues);
    return {
      catalogues: listed.map((catalogue) => ({
        ...catalogue,
        entries: counts.get(catalogue.name) ?? 0,
      })),
    };
  },
});

const reasonOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

export const query = defineHandler({
  trigger: Query,
  handler: async ({ payload }, { readModel }) => {
    const db = await readModel(catalogueDb);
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
