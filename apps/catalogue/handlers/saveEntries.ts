import { defineHandler } from "stelisjs";
import { SaveEntries } from "../commands.ts";
import { EntrySaved, streamOf } from "../events.ts";
import { catalogues } from "../projection.ts";
import type { Catalogue, Entry } from "../schema.ts";
import { describeFields, fieldsOf, fits, unknownCatalogue } from "./fields.ts";

function wrongIn(catalogue: Catalogue, entry: Entry): string | undefined {
  const { key } = catalogue;
  const keyValue = entry[key];
  if (keyValue === undefined || keyValue === null || keyValue === "") {
    return `it has no value for the key ${key}`;
  }
  const fields = fieldsOf(catalogue);
  for (const [name, value] of Object.entries(entry)) {
    const field = fields.get(name);
    if (field === undefined) {
      return `${catalogue.name} has no field ${name}. Its fields are: ${describeFields(catalogue.fields)}. Add the field with catalogue.AddFields first`;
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
    const { catalogue: name, entries } = payload;
    const catalogue = (await getState(catalogues)).catalogues[name];
    if (catalogue === undefined) {
      throw unknownCatalogue(name);
    }
    entries.forEach((entry, index) => {
      const wrong = wrongIn(catalogue, entry);
      if (wrong !== undefined) {
        const keyValue = entry[catalogue.key];
        const which =
          typeof keyValue === "string" || typeof keyValue === "number"
            ? ` (${catalogue.key} ${JSON.stringify(keyValue)})`
            : "";
        throw new Error(
          `Nothing was saved. Entry ${index + 1}${which} is wrong: ${wrong}.`,
        );
      }
    });
    for (const fields of entries) {
      await emit(
        EntrySaved.create({
          catalogue: name,
          key: String(fields[catalogue.key]),
          fields,
          bot,
        }),
        { streamId: streamOf(name) },
      );
    }
    return { saved: entries.length };
  },
});
