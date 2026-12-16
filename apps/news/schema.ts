import { MAX_CHANNEL_TOPIC } from "stelisjs/events";
import { z } from "zod";

export const MAX_ARTICLES = 50;

const fields = {
  title: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .describe(
      "The headline, in your words. It says what happened, so that a reader who reads nothing else knows the news. No teaser, no question, no superlative, and nothing held back to make the reader open the article.",
    ),
  description: z
    .string()
    .trim()
    .min(1)
    .describe(
      "What the article says, in a few sentences of plain text, in your words. Give the facts a reader needs: who, what, where, when, and the numbers. Read the article at its link when the site's summary lacks them.",
    ),
  priority: z
    .number()
    .int()
    .min(1)
    .max(5)
    .describe(
      "How important the article is, from 1 to 5. 1 is the most important. The page shows the articles in this order.",
    ),
};

const Picture = z.url({
  protocol: /^https?$/,
  error: ({ input }) =>
    input === undefined
      ? "An article needs a picture. Give the http or https address of one."
      : "A picture is an http or https address.",
});

const Link = z.url({
  protocol: /^https?$/,
  error: ({ input }) =>
    input === undefined
      ? "An article needs a link to the original article. Give its http or https address."
      : "A link is an http or https address.",
});

const Section = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .describe(
    "The section of the site the article is in, as one or two words: News, Sport, Business. Take it from `section` in the table when the site names one, and from what the article is about when it does not. Use few sections and spell each the same way every time: a layout of the page shows the articles in a block for each section.",
  );

/** An article as a bot sends it. Its link is what makes it the same article when published again. */
export const NewArticle = z.object({
  ...fields,
  section: Section.optional(),
  picture: Picture.describe(
    "The web address of a picture for the article, which the page shows with it. Every article needs one: the articles are not published when one has none.",
  ),
  link: Link.describe(
    "The web address of the original article, which the headline opens. Every article needs one: the articles are not published when one has none. The user's comments belong to the link: publish an article again with the link it had, and its comments stay with it.",
  ),
});
export type NewArticle = z.infer<typeof NewArticle>;

/** An article as the log holds it, with the id its link gives it; see `articleId`. */
export const Article = NewArticle.extend({ id: z.string() });
export type Article = z.infer<typeof Article>;

/**
 * The channel of an article's comments. The page's `<Comments>` opens it, as a public channel
 * with no bots, when the first comment is sent.
 */
export const commentsChannel = (articleId: string) => `news-${articleId}`;

/** What the channel of an article's comments is about, which every bot that takes a turn there is told. */
export const articleTopic = ({ title, description }: Article) =>
  `The user's comments on an article of the News page.\n\n${title}\n\n${description}`.slice(
    0,
    MAX_CHANNEL_TOPIC,
  );

/** The articles as the page shows them: by priority, and as given within one priority. */
export const inOrder = (articles: readonly Article[]) =>
  articles.toSorted((one, other) => one.priority - other.priority);
