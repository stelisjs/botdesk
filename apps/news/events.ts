import { event } from "stelisjs/events";
import { z } from "zod";
import { Article } from "./schema.ts";

export const EditionPublished = event(
  "news.EditionPublished",
  z.object({
    articles: z.array(Article),
    bot: z.string().optional(),
  }),
);

export const STREAM = "news";
