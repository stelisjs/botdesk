import type { Catalogue, Field, FieldType, Value } from "../schema.ts";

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

export const unknownCatalogue = (name: string) =>
  new Error(
    `There is no catalogue named "${name}". List them with catalogue.ListCatalogues, or make it with catalogue.CreateCatalogue.`,
  );

export const fieldsOf = ({ fields }: Catalogue) =>
  new Map(fields.map((field) => [field.name, field]));
