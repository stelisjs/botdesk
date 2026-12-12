import { MAX_CHANNEL_TOPIC } from "stelisjs/events";
import { z } from "zod";

export const MAX_ARTICLES = 50;

const ArticleId = z.string().trim().min(1).max(100);

const fields = {
  title: z.string().trim().min(1).max(200).describe("The headline."),
  description: z
    .string()
    .trim()
    .min(1)
    .describe("What the article says, in a few sentences of plain text."),
  picture: z
    .url({ protocol: /^https?$/, error: "A picture is an http or https address." })
    .optional()
    .describe(
      "The web address of a picture for the article. Leave it out when the article has none.",
    ),
  priority: z
    .number()
    .int()
    .min(1)
    .max(5)
    .describe(
      "How important the article is, from 1 to 5. 1 is the most important. The page shows the articles in this order, and the first one largest.",
    ),
};

/** An article as a bot sends it: the id is the bot's to give or leave out. */
export const NewArticle = z.object({
  id: ArticleId.optional().describe(
    "The article's id, which its comments belong to. When you publish an article again, give the id it had, and its comments stay with it. Leave it out for a new article, and the answer gives the id it got.",
  ),
  ...fields,
});
export type NewArticle = z.infer<typeof NewArticle>;

export const Article = z.object({ id: ArticleId, ...fields });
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
