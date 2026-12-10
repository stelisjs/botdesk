import type { Table, Field, FieldType, Value } from "../schema.ts";

export const describeFields = (fields: readonly Field[]) =>
  fields.map(({ name, type }) => `${name} (${type})`).join(", ");

export const repeatedField = (fields: readonly Field[]) =>
  fields.find(
    (field, index) =>
      fields.findIndex((other) => other.name === field.name) !== index,
  )?.name;

const TYPE_OF: Record<FieldType, string> = {
  text: "string",
  number: "number",
  boolean: "boolean",
};

export const fits = (type: FieldType, value: Value) =>
  value === null || typeof value === TYPE_OF[type];

export const unknownTable = (name: string) =>
  new Error(
    `There is no table named "${name}". List them with database.ListTables, or make it with database.CreateTable.`,
  );

export const fieldsOf = ({ fields }: Table) =>
  new Map(fields.map((field) => [field.name, field]));
