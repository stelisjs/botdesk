import {
  defineUiHandler,
  eventUnion,
  uiCommand,
  uiEvent,
} from "stelisjs/events";
import { createStore } from "stelisjs/react";
import { z } from "zod";
import { Query } from "../../apps/catalogue/commands.ts";
import {
  CatalogueCreated,
  EntrySaved,
  FieldsAdded,
} from "../../apps/catalogue/events.ts";
import {
  reduceCatalogues,
  type CatalogueEvent,
} from "../../apps/catalogue/projection.ts";
import { Row, type Catalogue } from "../../apps/catalogue/schema.ts";

export const LoadEntries = uiCommand(
  "LoadEntries",
  z.object({ catalogue: z.string().min(1) }),
);

const Entries = z.object({
  catalogue: z.string(),
  rows: z.array(Row),
  count: z.number(),
  truncated: z.boolean(),
});
export type Entries = z.infer<typeof Entries>;

export const EntriesRead = uiEvent("EntriesRead", Entries);

export const LoadBotCatalogues = uiCommand(
  "LoadBotCatalogues",
  z.object({ bot: z.string().min(1) }),
);

/** A catalogue the bot made or saved entries in. */
const BotCatalogue = z.object({
  name: z.string(),
  made: z.boolean(),
  /** How many of its entries the bot saved last. */
  saved: z.number(),
});
export type BotCatalogue = z.infer<typeof BotCatalogue>;

export const BotCataloguesRead = uiEvent(
  "BotCataloguesRead",
  z.object({ bot: z.string(), catalogues: z.array(BotCatalogue) }),
);

export const EntriesRefused = uiEvent(
  "EntriesRefused",
  z.object({ reason: z.string() }),
);

const quoted = (name: string) => `"${name.replaceAll('"', '""')}"`;

const text = (value: string) => `'${value.replaceAll("'", "''")}'`;

export const loadEntries = defineUiHandler({
  trigger: LoadEntries,
  handler: async ({ payload: { catalogue } }, { query, emit }) => {
    const table = quoted(catalogue);
    const counted = await query(
      Query.create({ sql: `select count(*) as count from ${table}` }),
    );
    const { rows, truncated } = await query(
      Query.create({ sql: `select * from ${table} order by saved_at desc` }),
    );
    const count = Number(counted.rows[0]?.["count"] ?? rows.length);
    await emit(EntriesRead.create({ catalogue, rows, count, truncated }));
  },
});

/** The catalogues the bot made or saved entries in, with how many of their entries it saved last. */
export function botCataloguesSql(bot: string) {
  const id = text(bot);
  return `select name, created_by is ${id} as made,
      (select count(*) from entries
       where catalogue = catalogues.name and saved_by is ${id}) as saved
    from catalogues
    where created_by is ${id}
      or exists (select 1 from entries
                 where catalogue = catalogues.name and saved_by is ${id})
    order by name`;
}

export const loadBotCatalogues = defineUiHandler({
  trigger: LoadBotCatalogues,
  handler: async ({ payload: { bot } }, { query, emit }) => {
    const { rows } = await query(Query.create({ sql: botCataloguesSql(bot) }));
    const catalogues = rows.map((row) => ({
      name: String(row["name"]),
      made: Boolean(row["made"]),
      saved: Number(row["saved"]),
    }));
    await emit(BotCataloguesRead.create({ bot, catalogues }));
  },
});

export interface CataloguePage {
  /** Undefined until the page has the `catalogues` snapshot. */
  catalogues?: Record<string, Catalogue>;
  /** How many `EntrySaved` and `FieldsAdded` each catalogue has had. */
  changes: Record<string, number>;
  /** The entries last read of each catalogue. */
  entries: Record<string, Entries>;
  /** The catalogues each bot made or saved in, as last read. */
  byBot?: Record<string, BotCatalogue[]>;
  refused?: string;
}

export const CataloguePageEvent = eventUnion(
  CatalogueCreated,
  FieldsAdded,
  EntrySaved,
  EntriesRead,
  EntriesRefused,
  BotCataloguesRead,
);
type CataloguePageEvent = z.infer<typeof CataloguePageEvent>;

const changed = (page: CataloguePage, catalogue: string): CataloguePage => ({
  ...page,
  changes: {
    ...page.changes,
    [catalogue]: (page.changes[catalogue] ?? 0) + 1,
  },
});

const foldCatalogues = (page: CataloguePage, event: CatalogueEvent) =>
  reduceCatalogues({ catalogues: page.catalogues ?? {} }, event).catalogues;

export function reduceCataloguePage(
  page: CataloguePage,
  event: CataloguePageEvent,
): CataloguePage {
  switch (event.type) {
    case EntriesRead.name: {
      const { refused: _, ...rest } = page;
      return {
        ...rest,
        entries: { ...page.entries, [event.payload.catalogue]: event.payload },
      };
    }
    case BotCataloguesRead.name:
      return {
        ...page,
        byBot: { ...page.byBot, [event.payload.bot]: event.payload.catalogues },
      };
    case EntriesRefused.name:
      return { ...page, refused: event.payload.reason };
    case EntrySaved.name:
      return changed(page, event.payload.catalogue);
    case CatalogueCreated.name:
      return { ...page, catalogues: foldCatalogues(page, event) };
    case FieldsAdded.name:
      return changed(
        { ...page, catalogues: foldCatalogues(page, event) },
        event.payload.catalogue,
      );
  }
}

export const catalogueStore = createStore({
  commands: { LoadEntries, LoadBotCatalogues },
  handlers: [loadEntries, loadBotCatalogues],
  events: CataloguePageEvent,
  initial: { changes: {}, entries: {} } as CataloguePage,
  reduce: reduceCataloguePage,
  snapshot: "catalogues",
  failed: EntriesRefused,
});

export const {
  StoreProvider: CatalogueProvider,
  useStore: useCatalogues,
  useCommands: useCatalogueCommands,
} = catalogueStore;

/** Changes with every catalogue event, so a view of the catalogues knows to read them again. */
export const catalogueVersion = (page: CataloguePage) =>
  Object.keys(page.catalogues ?? {}).length +
  Object.values(page.changes).reduce((sum, count) => sum + count, 0);
