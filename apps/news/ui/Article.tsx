import {
  ArrowUpRightIcon,
  EllipsisIcon,
  LinkIcon,
  MessageCircleIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useChats, type Chats } from "stelisjs/react";
import { commentsChannel, type Article } from "../schema.ts";
import { siteOf } from "../sources.ts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../../ui/botdesk/components/ui/dropdown-menu.tsx";
import { cn } from "../../../ui/botdesk/lib/utils.ts";
import { useCommenting } from "./commenting.ts";

export const SUMMARY = "text-pretty text-(--news-muted)";

/**
 * An article's picture, cropped to the box its class gives it. A picture may not load: the box
 * is then dotted, so the article keeps its place in the page.
 */
export function Picture({
  article: { picture },
  lead = false,
  className,
}: {
  article: Article;
  lead?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        aria-hidden
        className={cn("news-dots w-full opacity-40", className)}
      />
    );
  }
  return (
    <img
      src={picture}
      alt=""
      referrerPolicy="no-referrer"
      {...(lead ? { fetchPriority: "high" } : { loading: "lazy" })}
      className={cn("block w-full bg-(--news-tint) object-cover", className)}
      onError={() => setFailed(true)}
    />
  );
}

/** An article's headline. It is text, not a link: the site under the article opens the original. */
export function Headline({
  article: { title },
  as: Heading,
  className,
}: {
  article: Article;
  as: "h2" | "h3";
  className?: string;
}) {
  return (
    <Heading
      className={cn(
        "font-serif font-bold tracking-[-0.01em] text-balance",
        className,
      )}
    >
      {title}
    </Heading>
  );
}

/** How many comments the channel holds: what you and the bots said there. */
const commentsIn = ({ chats }: Chats, channel: string) =>
  (chats[channel] ?? []).filter(
    ({ from, notice }) =>
      (from === "user" || from === "bot") && notice === undefined,
  ).length;

const useCommentCount = ({ id }: Article) =>
  useChats((chats) => commentsIn(chats, commentsChannel(id)));

const counted = (count: number) =>
  `${count} ${count === 1 ? "comment" : "comments"}`;

/**
 * What is under an article's text: its site, which is the article's one link to the original and
 * opens it outside Botdesk, and how many comments the article has once it has any. The count
 * opens the comments, as the article's menu does.
 */
export function Footer({ article }: { article: Article }) {
  const count = useCommentCount(article);
  const { commenting, toggle } = useCommenting(article);
  return (
    <footer className="flex flex-wrap items-center gap-x-3 text-(--news-muted)">
      <a
        href={article.link}
        target="_blank"
        rel="noreferrer"
        aria-label={`${siteOf(article.link)}: ${article.title}`}
        className="inline-flex min-h-8 min-w-0 items-center gap-0.5 font-mono text-[0.6875rem] tracking-[0.06em] uppercase decoration-(--news-accent) underline-offset-4 outline-offset-2 outline-(--news-accent) hover:text-(--news-accent) hover:underline focus-visible:outline-2"
      >
        <span className="truncate">{siteOf(article.link)}</span>
        <ArrowUpRightIcon aria-hidden className="size-3.5 shrink-0" />
      </a>
      {count > 0 && (
        <button
          type="button"
          aria-label={`Comments on ${article.title}`}
          aria-expanded={commenting}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-sm px-2 text-[0.8125rem] font-medium outline-offset-2 outline-(--news-accent) hover:text-(--news-accent) focus-visible:outline-2 aria-expanded:text-(--news-accent)"
          onClick={toggle}
        >
          <MessageCircleIcon aria-hidden className="size-4 shrink-0" />
          {counted(count)}
        </button>
      )}
    </footer>
  );
}

/**
 * The article's menu, behind a button in its corner. The button shows while the pointer is over
 * the article or the focus is in it, and stays while the menu or the comments are open.
 */
function Options({ article }: { article: Article }) {
  const count = useCommentCount(article);
  const { commenting, toggle } = useCommenting(article);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Options for ${article.title}`}
        className="news-options absolute top-1.5 right-1.5 z-2 flex size-8 items-center justify-center rounded-full border border-(--news-rule) bg-(--news-paper) text-(--news-ink) shadow-sm outline-offset-2 outline-(--news-accent) hover:text-(--news-accent) focus-visible:outline-2"
      >
        <EllipsisIcon aria-hidden className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-44">
        <DropdownMenuItem onClick={toggle}>
          <MessageCircleIcon />
          {commenting
            ? "Hide comments"
            : count === 0
              ? "Comment"
              : counted(count)}
        </DropdownMenuItem>
        <DropdownMenuItem
          render={<a href={article.link} target="_blank" rel="noreferrer" />}
        >
          <ArrowUpRightIcon />
          Open on {siteOf(article.link)}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => void navigator.clipboard?.writeText(article.link)}
        >
          <LinkIcon />
          Copy link
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * An article of the page, in the box a layout gives it. It carries its menu, and while its
 * comments are open it is marked, so the page shows which article they are on and the comments
 * know what to float beside.
 */
export function ArticleBox({
  article,
  className,
  children,
}: {
  article: Article;
  className?: string;
  children: ReactNode;
}) {
  const { commenting } = useCommenting(article);
  return (
    <article
      data-article={article.id}
      data-commenting={commenting ? "" : undefined}
      className={cn("news-article relative", className)}
    >
      {children}
      <Options article={article} />
    </article>
  );
}
