import { command } from "stelisjs/events";
import { z } from "zod";
import { MAX_ARTICLES, NewArticle } from "./schema.ts";

export const PublishArticles = command(
  "news.PublishArticles",
  z
    .object({
      articles: z.array(NewArticle).min(1).max(MAX_ARTICLES),
    })
    .describe(
      `Publish articles on the News page, which shows them to the user as a news site does. Send the whole front page in one call, up to ${MAX_ARTICLES} articles, each with a picture and a link to the original article. The articles you send replace the ones that were on the page.`,
    ),
  {
    result: z.object({
      published: z.number(),
      /** The id of each article, in the order sent. */
      ids: z.array(z.string()),
    }),
  },
);

export const tools = [PublishArticles];
