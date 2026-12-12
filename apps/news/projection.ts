import { eventUnion, projection, type Envelope } from "stelisjs/events";
import type { z } from "zod";
import { EditionPublished } from "./events.ts";
import type { Article } from "./schema.ts";

export const NewsEvent = eventUnion(EditionPublished);
export type NewsEvent = z.infer<typeof NewsEvent>;

/** The articles of one `news.PublishArticles`. */
export interface Edition {
  articles: Article[];
  /** The bot that published them; absent when no bot did. */
  bot?: string;
  publishedAt: string;
}

export interface FrontPage {
  /** The edition published last, or `null` before the first. */
  edition: Edition | null;
}

export const noFrontPage = (): FrontPage => ({ edition: null });

export function reduceFrontPage(
  _: FrontPage,
  { payload: { articles, bot } }: NewsEvent,
  { timestamp }: Envelope,
): FrontPage {
  return {
    edition: {
      articles,
      ...(bot === undefined ? {} : { bot }),
      publishedAt: timestamp.toISOString(),
    },
  };
}

export const frontPage = projection(NewsEvent, {
  initial: noFrontPage,
  reduce: reduceFrontPage,
});
