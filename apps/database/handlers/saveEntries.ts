import { defineHandler } from "stelisjs";
import { SaveEntries } from "../commands.ts";
import { EntrySaved, streamOf } from "../events.ts";
import { tables } from "../projection.ts";
import type { Table, Entry } from "../schema.ts";
import { describeFields, fieldsOf, fits, unknownTable } from "./fields.ts";

function wrongIn(table: Table, entry: Entry): string | undefined {
  const { key } = table;
  const keyValue = entry[key];
  if (keyValue === undefined || keyValue === null || keyValue === "") {
    return `it has no value for the key ${key}`;
  }
  const fields = fieldsOf(table);
  for (const [name, value] of Object.entries(entry)) {
    const field = fields.get(name);
    if (field === undefined) {
      return `${table.name} has no field ${name}. Its fields are: ${describeFields(table.fields)}. Add the field with database.AddFields first`;
    }
    if (!fits(field.type, value)) {
      return `the field ${name} is ${field.type}, and ${JSON.stringify(value)} is not`;
    }
  }
  return undefined;
}

export default defineHandler({
  trigger: SaveEntries,
  handler: async ({ payload }, { bot, emit, getState }) => {
    const { table: name, entries } = payload;
    const table = (await getState(tables)).tables[name];
    if (table === undefined) {
      throw unknownTable(name);
    }
    entries.forEach((entry, index) => {
      const wrong = wrongIn(table, entry);
      if (wrong !== undefined) {
        const keyValue = entry[table.key];
        const which =
          typeof keyValue === "string" || typeof keyValue === "number"
            ? ` (${table.key} ${JSON.stringify(keyValue)})`
            : "";
        throw new Error(
          `Nothing was saved. Entry ${index + 1}${which} is wrong: ${wrong}.`,
        );
      }
    });
    for (const fields of entries) {
      await emit(
        EntrySaved.create({
          table: name,
          key: String(fields[table.key]),
          fields,
          bot,
        }),
        { streamId: streamOf(name) },
      );
    }
    return { saved: entries.length };
  },
});
