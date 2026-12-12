import { event } from "stelisjs/events";
import { z } from "zod";
import { Article } from "./schema.ts";

const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** An article of version 1, which had no id. */
type Unnamed = Omit<Article, "id">;

export const EditionPublished = event(
  "news.EditionPublished",
  z.object({
    articles: z.array(Article),
    bot: z.string().optional(),
  }),
  {
    version: 2,
    upcast: {
      // Version 1 had no ids. An article gets one from its place and its title, the same at every read.
      1: ({ articles, ...rest }: { articles: Unnamed[] }) => ({
        ...rest,
        articles: articles.map((article, index) => ({
          id: `${index + 1}-${slug(article.title)}`,
          ...article,
        })),
      }),
    },
  },
);

export const STREAM = "news";
