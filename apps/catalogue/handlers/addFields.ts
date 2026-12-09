import { defineHandler } from "stelisjs";
import { AddFields } from "../commands.ts";
import { FieldsAdded, streamOf } from "../events.ts";
import { catalogues } from "../projection.ts";
import { fieldsOf, repeatedField, unknownCatalogue } from "./fields.ts";

export default defineHandler({
  trigger: AddFields,
  handler: async ({ payload }, { bot, emit, getState }) => {
    const { catalogue, fields } = payload;
    const existing = (await getState(catalogues)).catalogues[catalogue];
    if (existing === undefined) {
      throw unknownCatalogue(catalogue);
    }
    const has = fieldsOf(existing);
    const present = fields.find((field) => has.has(field.name));
    if (present !== undefined) {
      throw new Error(`${catalogue} already has the field ${present.name}.`);
    }
    const repeated = repeatedField(fields);
    if (repeated !== undefined) {
      throw new Error(`The field ${repeated} is listed twice.`);
    }
    await emit(FieldsAdded.create({ catalogue, fields, bot }), {
      streamId: streamOf(catalogue),
    });
  },
});
