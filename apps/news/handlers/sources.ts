import { defineHandler } from "stelisjs";
import { checkMessage } from "../bots.ts";
import {
  AddSource,
  ChangeSource,
  CheckSource,
  ListSources,
  RemoveSource,
} from "../commands.ts";
import { TableCreated, streamOf } from "../database/events.ts";
import { tables } from "../database/projection.ts";
import {
  SourceAdded,
  SourceChanged,
  SourceRemoved,
  STREAM,
} from "../events.ts";
import { FOUND } from "../found.ts";
import { newsPage, type NewsPage } from "../projection.ts";
import { siteOf, sourceId } from "../sources.ts";
import { tell } from "../tell.ts";

function sourceIn({ sources }: NewsPage, id: string) {
  const source = sources.find((each) => each.id === id);
  if (source === undefined) {
    throw new Error(`There is no source "${id}".`);
  }
  return source;
}

export const addSource = defineHandler({
  trigger: AddSource,
  handler: async ({ payload: { url, name, layout } }, { emit, getState }) => {
    const id = sourceId(url);
    const same = (await getState(newsPage)).sources.find(
      (each) => each.id === id,
    );
    if (same !== undefined) {
      throw new Error(`You already follow ${same.url} as ${same.name}.`);
    }
    // The first source makes the table the bots keep what they find in. A table of that name
    // that a bot made stays as it is.
    if ((await getState(tables)).tables[FOUND.name] === undefined) {
      await emit(TableCreated.create(FOUND), {
        streamId: streamOf(FOUND.name),
      });
    }
    await emit(
      SourceAdded.create({ id, name: name ?? siteOf(url), url, layout }),
      { streamId: STREAM },
    );
  },
});

export const changeSource = defineHandler({
  trigger: ChangeSource,
  handler: async ({ payload: { id, name, layout } }, { emit, getState }) => {
    const source = sourceIn(await getState(newsPage), id);
    if (source.name !== name || source.layout !== layout) {
      await emit(SourceChanged.create({ id, name, layout }), {
        streamId: STREAM,
      });
    }
  },
});

export const removeSource = defineHandler({
  trigger: RemoveSource,
  handler: async ({ payload: { id } }, { emit, getState }) => {
    sourceIn(await getState(newsPage), id);
    await emit(SourceRemoved.create({ id }), { streamId: STREAM });
  },
});

export const checkSource = defineHandler({
  trigger: CheckSource,
  handler: async ({ payload: { id } }, ctx) => {
    const page = await ctx.getState(newsPage);
    const source = sourceIn(page, id);
    const { reader } = page.bots;
    if (reader === undefined) {
      throw new Error("The News Reader is not made yet. Set up Botdesk first.");
    }
    await tell(reader, source, checkMessage(source), ctx);
  },
});

export const listSources = defineHandler({
  trigger: ListSources,
  handler: async (_, { getState }) => {
    const { sources, editions } = await getState(newsPage);
    return {
      sources: sources.map((source) => {
        const publishedAt = editions[source.id]?.publishedAt;
        return {
          ...source,
          ...(publishedAt === undefined ? {} : { publishedAt }),
        };
      }),
    };
  },
});
