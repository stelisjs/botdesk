import { eventUnion, projection } from "stelisjs/events";
import type { z } from "zod";
import { TableCreated, FieldsAdded } from "./events.ts";
import type { Table } from "./schema.ts";

export const TableEvent = eventUnion(TableCreated, FieldsAdded);
export type TableEvent = z.infer<typeof TableEvent>;

export interface Tables {
  tables: Record<string, Table>;
}

export const noTables = (): Tables => ({ tables: {} });

export function reduceTables(
  { tables }: Tables,
  event: TableEvent,
): Tables {
  switch (event.type) {
    case TableCreated.name: {
      const { name, description, key, fields } = event.payload;
      return {
        tables: { ...tables, [name]: { name, description, key, fields } },
      };
    }
    case FieldsAdded.name: {
      const { table, fields } = event.payload;
      const existing = tables[table];
      return existing === undefined
        ? { tables }
        : {
            tables: {
              ...tables,
              [table]: {
                ...existing,
                fields: [...existing.fields, ...fields],
              },
            },
          };
    }
  }
}

export const tables = projection(TableEvent, {
  initial: noTables,
  reduce: reduceTables,
});
