import { z } from "zod";
import { FOUND } from "./found.ts";
import type { Source } from "./sources.ts";

/** What each of the app's two bots does. */
export const Role = z.enum(["reader", "editor"]);
export type Role = z.infer<typeof Role>;

/** The MCP server the reader opens the sites with, as Botdesk's library names it. */
export const BROWSER = "playwright";

/** What the library gets under `BROWSER` when it has no server of that name. */
export const BROWSER_SERVER = {
  description: "Drives a browser",
  command: "npx",
  args: ["@playwright/mcp@latest", "--headless"],
};

/** The two bots the app makes: what each is called, its profile, and the servers its form has ticked. */
export const BOTS: Record<
  Role,
  { name: string; prompt: string; servers: string[] }
> = {
  reader: {
    name: "News Reader",
    servers: [BROWSER],
    prompt: [
      "You read the sites the user follows on the News page.",
      `When you are told to check a source, do what the tool \`news.ListSources\` says: open the site in the browser, and save every article its page shows to the table \`${FOUND.name}\`, with where it sits on the page and how important the site holds it.`,
      "Save what the site says and change none of it. The News Editor, another bot, rewrites and publishes it once you have saved.",
    ].join(" "),
  },
  editor: {
    name: "News Editor",
    servers: [],
    prompt: [
      "You publish the News page.",
      `When you are told that a source's articles were saved, read them from the table \`${FOUND.name}\` and publish that source with \`news.PublishArticles\`.`,
      "Write every headline again so that it says what happened, with no clickbait.",
      "Write every summary again so that it holds the facts of the article: who, what, where, when, and the numbers. Read the article at its link when the site's summary lacks them.",
    ].join(" "),
  },
};

/**
 * What a message to one of the bots carries beside its text: the source it is about. The page
 * reads it to say which source a bot is at work on.
 */
export const about = ({ id }: Pick<Source, "id">) => ({ newsSource: id });

/** The source a message to one of the bots is about, when it is such a message. */
export const sourceOf = (data: Record<string, unknown> | undefined) =>
  typeof data?.["newsSource"] === "string" ? data["newsSource"] : undefined;

const named = ({ name, id, url }: Source) => `${name} (id \`${id}\`, ${url})`;

/** What the reader is told when a source is to be checked. */
export const checkMessage = (source: Source) =>
  `Check the source ${named(source)} now, as \`news.ListSources\` says.`;

/**
 * What the editor is told once the reader has saved a source's articles. `since` is when the
 * source was last published: the articles saved after it are the ones the site shows now.
 */
export const publishMessage = (source: Source, since?: string) =>
  [
    `Articles of the source ${named(source)} were saved to the table \`${FOUND.name}\`. Publish the source with \`news.PublishArticles\`.`,
    `Read its articles with \`news.Query\`: \`select * from ${FOUND.name} where source = '${source.id}'${since === undefined ? "" : ` and saved_at >= '${since}'`} order by priority, position\`.`,
  ].join(" ");
