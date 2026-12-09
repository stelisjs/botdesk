import { z } from "zod";

const RESERVED_CATALOGUES = ["catalogues", "fields", "entries"];
const RESERVED_PREFIXES = ["sqlite_", "stelis_"];
const RESERVED_FIELDS = ["saved_by", "saved_at"];

const Name = z
  .string()
  .max(40, { error: "A name has at most 40 characters." })
  .regex(/^[a-z][a-z0-9_]*$/, {
    error:
      "A name is lower case letters, digits and _, and starts with a letter.",
  });

export const CatalogueName = Name.refine(
  (name) =>
    !RESERVED_CATALOGUES.includes(name) &&
    !RESERVED_PREFIXES.some((prefix) => name.startsWith(prefix)),
  {
    error: `A catalogue cannot be called ${RESERVED_CATALOGUES.join(", ")}, or start with ${RESERVED_PREFIXES.join(" or ")}.`,
  },
).describe("The catalogue's name, such as `companies`.");

export const FieldName = Name.refine(
  (name) => !RESERVED_FIELDS.includes(name),
  { error: `A field cannot be called ${RESERVED_FIELDS.join(" or ")}.` },
);

export const FieldType = z.enum(["text", "number", "boolean"]);
export type FieldType = z.infer<typeof FieldType>;

export const Field = z.object({
  name: FieldName.describe("The field's name, which is its column in SQL."),
  type: FieldType,
  description: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe("What the field holds, when its name does not say."),
});
export type Field = z.infer<typeof Field>;

export const Value = z.union([z.string(), z.number(), z.boolean(), z.null()]);
export type Value = z.infer<typeof Value>;

export const Entry = z
  .record(z.string(), Value)
  .describe(
    "One entry: the value of each field to save, by field name. The key's value is required, and `null` clears a field.",
  );
export type Entry = z.infer<typeof Entry>;

export const Catalogue = z.object({
  name: CatalogueName,
  description: z.string(),
  key: FieldName,
  fields: z.array(Field),
});
export type Catalogue = z.infer<typeof Catalogue>;

export const Row = z.record(z.string(), z.unknown());
export type Row = z.infer<typeof Row>;
