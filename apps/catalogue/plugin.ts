import { definePlugin } from "stelisjs";
import {
  AddFields,
  CreateCatalogue,
  ListCatalogues,
  Query,
  SaveEntries,
  tools,
} from "./commands.ts";
import { CatalogueCreated, EntrySaved, FieldsAdded } from "./events.ts";
import addFields from "./handlers/addFields.ts";
import createCatalogue from "./handlers/createCatalogue.ts";
import { listCatalogues, query } from "./handlers/queries.ts";
import saveEntries from "./handlers/saveEntries.ts";
import { catalogues } from "./projection.ts";
import { catalogueDb } from "./readModel.ts";

export const catalogue = definePlugin({
  name: "catalogue",
  description: "Lists that bots share and fill",
  events: { CatalogueCreated, FieldsAdded, EntrySaved },
  commands: { ListCatalogues, CreateCatalogue, AddFields, SaveEntries, Query },
  handlers: [createCatalogue, addFields, saveEntries, listCatalogues, query],
  cacheProjections: [catalogues],
  readModels: { catalogueDb },
  mcp: { tools },
});
