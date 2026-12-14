import { defineHandler } from "stelisjs";
import { AddFields } from "../commands.ts";
import { FieldsAdded, streamOf } from "../events.ts";
import { tables } from "../projection.ts";
import { fieldsOf, repeatedField, unknownTable } from "./fields.ts";

export default defineHandler({
  trigger: AddFields,
  handler: async ({ payload }, { bot, emit, getState }) => {
    const { table, fields } = payload;
    const existing = (await getState(tables)).tables[table];
    if (existing === undefined) {
      throw unknownTable(table);
    }
    const has = fieldsOf(existing);
    const present = fields.find((field) => has.has(field.name));
    if (present !== undefined) {
      throw new Error(`${table} already has the field ${present.name}.`);
    }
    const repeated = repeatedField(fields);
    if (repeated !== undefined) {
      throw new Error(`The field ${repeated} is listed twice.`);
    }
    await emit(FieldsAdded.create({ table, fields, bot }), {
      streamId: streamOf(table),
    });
  },
});
