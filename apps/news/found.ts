import type { Table } from "./database/schema.ts";

/**
 * The table of what the bots found on the sources. The page's first source makes it, so the bot
 * that reads the sites and the bot that publishes agree on its name and fields without a word
 * between them.
 */
export const FOUND: Table = {
  name: "articles",
  description:
    "The articles on the sites the News page follows, as each site shows them. The bot that reads a site saves them here, and the bot that publishes reads them here.",
  key: "link",
  fields: [
    { name: "link", type: "text", description: "The address of the article." },
    {
      name: "source",
      type: "text",
      description: "The id of the source it is on, as news.ListSources gives it.",
    },
    {
      name: "title",
      type: "text",
      description: "The headline, as the site has it.",
    },
    {
      name: "summary",
      type: "text",
      description: "What the site says under the headline.",
    },
    {
      name: "picture",
      type: "text",
      description: "The address of the picture the site shows with it.",
    },
    {
      name: "position",
      type: "number",
      description:
        "Its place on the site's page, counted from the top. 1 is the first article a reader sees.",
    },
    {
      name: "featured",
      type: "boolean",
      description:
        "The site gives it more room than most: it is the lead, has a large picture or sits in the top block.",
    },
    {
      name: "section",
      type: "text",
      description:
        "The part of the site's page it is in, such as Top stories or Sport, when the site names it.",
    },
    {
      name: "priority",
      type: "number",
      description:
        "How important the site holds it, from 1 to 5. 1 is the most important. Work it out from position, featured and section.",
    },
  ],
};
