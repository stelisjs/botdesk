import { ConcurrencyError, defineHandler } from "stelisjs";
import { CreateTable } from "../commands.ts";
import { TableCreated, streamOf } from "../events.ts";
import { tables } from "../projection.ts";
import type { Table } from "../schema.ts";
import { describeFields, repeatedField } from "./fields.ts";

const taken = ({ name, key, fields }: Table) =>
  new Error(
    `A table named "${name}" already exists. Its key is ${key} and its fields are: ${describeFields(fields)}. Save to it, or add the fields it lacks with database.AddFields.`,
  );

export default defineHandler({
  trigger: CreateTable,
  handler: async ({ payload }, { bot, emit, getState }) => {
    const { name, description, key, fields } = payload;
    const existing = (await getState(tables)).tables[name];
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
        TableCreated.create({ name, description, key, fields, bot }),
        { streamId: streamOf(name), expectedVersion: 0 },
      );
    } catch (error) {
      const made = (await getState(tables)).tables[name];
      if (error instanceof ConcurrencyError && made !== undefined) {
        throw taken(made);
      }
      throw error;
    }
  },
});
