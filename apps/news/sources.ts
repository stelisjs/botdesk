import { z } from "zod";

/** The ways the page lays out a source's articles. The first is what a new source gets. */
export const LAYOUTS = ["front-page", "front-page-2", "list", "magazine"] as const;

export const Layout = z
  .enum(LAYOUTS)
  .describe(
    "How the page lays out the source's articles. `front-page`: the first article large, three under it, then the rest. `front-page-2`: a block for each section of the site, with a lead, a column of stories and a column of headlines. `list`: one numbered column. `magazine`: a grid of pictures.",
  );
export type Layout = z.infer<typeof Layout>;

export const SourceName = z.string().trim().min(1).max(60);

/** The address of the page of a site that shows its news. */
export const SourceUrl = z.url({
  protocol: /^https?$/,
  error: "A source is the http or https address of a site.",
});

/** A site the user follows. Its id comes from its address; see `sourceId`. */
export const Source = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  layout: Layout,
});
export type Source = z.infer<typeof Source>;

/** The site at an address, as a reader names it: `theverge.com`. */
export const siteOf = (url: string) =>
  URL.parse(url)?.hostname.replace(/^www\./, "") ?? "";

/**
 * The id of the source at this address: the site and the path in lower case, with `-` for what is
 * neither a letter nor a digit. `https://www.bbc.com/news` gives `bbc-com-news`. A bot reads it
 * in a table and the user in the page's address, so it says which site it is.
 */
export function sourceId(url: string): string {
  const { pathname, search } = new URL(url);
  return `${siteOf(url)}${pathname}${search}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}
