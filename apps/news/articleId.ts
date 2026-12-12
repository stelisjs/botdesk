import { createHash } from "node:crypto";

/**
 * The id of the article with this link, the same every time it is published. Its comments'
 * channel is named by it, so the comments stay with the article.
 */
export const articleId = (link: string) =>
  createHash("sha256").update(link).digest("hex").slice(0, 16);
