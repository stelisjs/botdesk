import { event } from "stelisjs/events";
import { z } from "zod";
import { CatalogueName, Entry, Field, FieldName } from "./schema.ts";

const Bot = z.string().optional();

export const CatalogueCreated = event(
  "catalogue.CatalogueCreated",
  z.object({
    name: CatalogueName,
    description: z.string(),
    key: FieldName,
    fields: z.array(Field),
    bot: Bot,
  }),
);

export const FieldsAdded = event(
  "catalogue.FieldsAdded",
  z.object({ catalogue: CatalogueName, fields: z.array(Field), bot: Bot }),
);

export const EntrySaved = event(
  "catalogue.EntrySaved",
  z.object({
    catalogue: CatalogueName,
    key: z.string(),
    fields: Entry,
    bot: Bot,
  }),
);

export const streamOf = (catalogue: string) => `catalogue-${catalogue}`;
