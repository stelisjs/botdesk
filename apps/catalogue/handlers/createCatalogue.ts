import { ConcurrencyError, defineHandler } from "stelisjs";
import { CreateCatalogue } from "../commands.ts";
import { CatalogueCreated, streamOf } from "../events.ts";
import { catalogues } from "../projection.ts";
import type { Catalogue } from "../schema.ts";
import { describeFields, repeatedField } from "./fields.ts";

const taken = ({ name, key, fields }: Catalogue) =>
  new Error(
    `A catalogue named "${name}" already exists. Its key is ${key} and its fields are: ${describeFields(fields)}. Save to it, or add the fields it lacks with catalogue.AddFields.`,
  );

export default defineHandler({
  trigger: CreateCatalogue,
  handler: async ({ payload }, { bot, emit, getState }) => {
    const { name, description, key, fields } = payload;
    const existing = (await getState(catalogues)).catalogues[name];
    if (existing !== undefined) {
      throw taken(existing);
    }
    const repeated = repeatedField(fields);
    if (repeated !== undefined) {
      throw new Error(`The field ${repeated} is listed twice.`);
    }
    if (!fields.some((field) => field.name === key)) {
      throw new Error(
        `The key ${key} is not one of the fields. Name one of: ${fields.map((field) => field.name).join(", ")}.`,
      );
    }
    try {
      await emit(
        CatalogueCreated.create({ name, description, key, fields, bot }),
        { streamId: streamOf(name), expectedVersion: 0 },
      );
    } catch (error) {
      const made = (await getState(catalogues)).catalogues[name];
      if (error instanceof ConcurrencyError && made !== undefined) {
        throw taken(made);
      }
      throw error;
    }
  },
});
