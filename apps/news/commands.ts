import { command, query } from "stelisjs/events";
import { z } from "zod";
import { FOUND } from "./found.ts";
import { MAX_ARTICLES, NewArticle } from "./schema.ts";
import { Layout, Source, SourceName, SourceUrl } from "./sources.ts";

/** The user follows a site. The News page sends it. */
export const AddSource = command(
  "news.AddSource",
  z.object({
    url: SourceUrl,
    /** Without one, the source is called by its site. */
    name: SourceName.optional(),
    layout: Layout,
  }),
);

export const ChangeSource = command(
  "news.ChangeSource",
  z.object({ id: z.string().min(1), name: SourceName, layout: Layout }),
);

export const RemoveSource = command(
  "news.RemoveSource",
  z.object({ id: z.string().min(1) }),
);

/** Tells the reader to check the source now. The page's Check now sends it. */
export const CheckSource = command(
  "news.CheckSource",
  z.object({ id: z.string().min(1) }),
);

/** Makes the reader and the editor, each unless the app already made it. */
export const MakeBots = command("news.MakeBots", z.object({}));

export const ListSources = query(
  "news.ListSources",
  z
    .object({})
    .describe(
      [
        "List the sites the user follows on the News page: each source's id, name, address and layout, when the user added it, and when its articles were last published.",
        `To check a source, open its address in a browser with your browser tools, such as Playwright's, and look at the page a reader gets. A plain fetch does not show where an article sits or how much room the site gives it, and those say how important the site holds it. Save every article the page shows to the table \`${FOUND.name}\` with \`news.SaveEntries\`, all of one source in one call. \`news.ListTables\` gives the table's fields: the source's id, the article's link, headline, summary and picture as the site has them, its position, whether it is featured, and the priority you work out from those.`,
        "Save what the site says and change none of it. The bot that publishes rewrites it.",
      ].join(" "),
    ),
  {
    result: z.object({
      sources: z.array(
        Source.extend({
          addedAt: z.string(),
          publishedAt: z.string().optional(),
        }),
      ),
    }),
  },
);

export const PublishArticles = command(
  "news.PublishArticles",
  z
    .object({
      source: z
        .string()
        .min(1)
        .describe("The id of the source the articles are from, as `news.ListSources` gives it."),
      articles: z.array(NewArticle).min(1).max(MAX_ARTICLES),
    })
    .describe(
      [
        `Publish the articles of one source on the News page, which shows them to the user in the source's layout. Send all of the source's articles in one call, up to ${MAX_ARTICLES}, each with a picture and a link to the original article. They replace the ones the page had for that source, and other sources keep theirs. An article you send again with the link it had keeps the user's comments.`,
        `What the site shows is in the table \`${FOUND.name}\`: \`select * from ${FOUND.name} where source = '<id>' and saved_at >= '<time>'\` with \`news.Query\`. Keep each article's priority unless the article itself shows the site overrated it.`,
        "Do not copy the site's headline and summary. Write both again, as `title` and `description` say. Give each article its `section`.",
      ].join(" "),
    ),
  {
    result: z.object({ published: z.number() }),
  },
);

export const tools = [ListSources, PublishArticles];
