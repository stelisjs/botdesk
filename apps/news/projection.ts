import { eventUnion, projection, type Envelope } from "stelisjs/events";
import type { z } from "zod";
import type { Role } from "./bots.ts";
import {
  BotMade,
  EditionPublished,
  SourceAdded,
  SourceChanged,
  SourceRemoved,
} from "./events.ts";
import type { Article } from "./schema.ts";
import type { Source } from "./sources.ts";

export const NewsEvent = eventUnion(
  SourceAdded,
  SourceChanged,
  SourceRemoved,
  EditionPublished,
  BotMade,
);
export type NewsEvent = z.infer<typeof NewsEvent>;

/** A source with when the user added it. */
export interface Followed extends Source {
  addedAt: string;
}

/** The articles of one `news.PublishArticles`. */
export interface Edition {
  articles: Article[];
  /** The bot that published them; absent when no bot did. */
  bot?: string;
  publishedAt: string;
}

export interface NewsPage {
  /** The sources, in the order the user added them. */
  sources: Followed[];
  /** The edition each source had published last, by the source's id. */
  editions: Record<string, Edition>;
  /** The bots the app made, by what each does. */
  bots: Partial<Record<Role, string>>;
}

export const noNews = (): NewsPage => ({ sources: [], editions: {}, bots: {} });

export function reduceNews(
  page: NewsPage,
  event: NewsEvent,
  { timestamp }: Envelope,
): NewsPage {
  switch (event.type) {
    case SourceAdded.name:
      return {
        ...page,
        sources: [
          ...page.sources.filter(({ id }) => id !== event.payload.id),
          { ...event.payload, addedAt: timestamp.toISOString() },
        ],
      };
    case SourceChanged.name: {
      const { id, name, layout } = event.payload;
      return {
        ...page,
        sources: page.sources.map((source) =>
          source.id === id ? { ...source, name, layout } : source,
        ),
      };
    }
    case SourceRemoved.name: {
      const { [event.payload.id]: _, ...editions } = page.editions;
      return {
        ...page,
        sources: page.sources.filter(({ id }) => id !== event.payload.id),
        editions,
      };
    }
    case EditionPublished.name: {
      const { source, articles, bot } = event.payload;
      // An edition from before the page had sources belongs to none, and the page shows none of it.
      if (source === undefined || !page.sources.some(({ id }) => id === source)) {
        return page;
      }
      return {
        ...page,
        editions: {
          ...page.editions,
          [source]: {
            articles,
            ...(bot === undefined ? {} : { bot }),
            publishedAt: timestamp.toISOString(),
          },
        },
      };
    }
    case BotMade.name:
      return {
        ...page,
        bots: { ...page.bots, [event.payload.role]: event.payload.bot },
      };
  }
}

export const newsPage = projection(NewsEvent, {
  initial: noNews,
  reduce: reduceNews,
});
