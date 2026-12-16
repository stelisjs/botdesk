import { event } from "stelisjs/events";
import { z } from "zod";
import { Role } from "./bots.ts";
import { Article } from "./schema.ts";
import { Layout, Source } from "./sources.ts";

export const SourceAdded = event("news.SourceAdded", Source);

export const SourceChanged = event(
  "news.SourceChanged",
  z.object({ id: z.string(), name: z.string(), layout: Layout }),
);

export const SourceRemoved = event(
  "news.SourceRemoved",
  z.object({ id: z.string() }),
);

export const EditionPublished = event(
  "news.EditionPublished",
  z.object({
    /** The id of the source the articles are from. An edition from before the page had sources has none. */
    source: z.string().optional(),
    articles: z.array(Article),
    bot: z.string().optional(),
  }),
);

/** The app made the bot that does `role`. It makes each once. */
export const BotMade = event(
  "news.BotMade",
  z.object({ role: Role, bot: z.string() }),
);

export const STREAM = "news";
