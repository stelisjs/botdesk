import { eventUnion, projection } from "stelisjs/events";
import type { z } from "zod";
import { CatalogueCreated, FieldsAdded } from "./events.ts";
import type { Catalogue } from "./schema.ts";

export const CatalogueEvent = eventUnion(CatalogueCreated, FieldsAdded);
export type CatalogueEvent = z.infer<typeof CatalogueEvent>;

export interface Catalogues {
  catalogues: Record<string, Catalogue>;
}

export const noCatalogues = (): Catalogues => ({ catalogues: {} });

export function reduceCatalogues(
  { catalogues }: Catalogues,
  event: CatalogueEvent,
): Catalogues {
  switch (event.type) {
    case CatalogueCreated.name: {
      const { name, description, key, fields } = event.payload;
      return {
        catalogues: { ...catalogues, [name]: { name, description, key, fields } },
      };
    }
    case FieldsAdded.name: {
      const { catalogue, fields } = event.payload;
      const existing = catalogues[catalogue];
      return existing === undefined
        ? { catalogues }
        : {
            catalogues: {
              ...catalogues,
              [catalogue]: {
                ...existing,
                fields: [...existing.fields, ...fields],
              },
            },
          };
    }
  }
}

export const catalogues = projection(CatalogueEvent, {
  initial: noCatalogues,
  reduce: reduceCatalogues,
});
