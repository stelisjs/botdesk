import { createContext, useContext } from "react";
import type { Article } from "../schema.ts";

/** Which article's comments float beside it. One article at a time. */
export interface Commenting {
  /** The id of the article, or `null` when no comments are open. */
  open: string | null;
  /** Opens the article's comments, or closes them when they are open. */
  toggle(article: Article): void;
}

export const CommentingContext = createContext<Commenting>({
  open: null,
  toggle: () => {},
});

export function useCommenting(article: Article) {
  const { open, toggle } = useContext(CommentingContext);
  return { commenting: open === article.id, toggle: () => toggle(article) };
}
