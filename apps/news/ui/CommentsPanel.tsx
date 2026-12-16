import { XIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { Comments } from "stelisjs/react";
import { articleTopic, commentsChannel, type Article } from "../schema.ts";

/**
 * An article's comments, floating beside it: the browser places the panel next to the article
 * that is marked as commented on, on the side that has room, and moves it with the page. They are
 * a public channel with the article's id in its own, which the chat opens on the first comment. A
 * bot joins when a comment mentions it.
 *
 * The panel stays open while you read or click elsewhere on the page, so a comment half written
 * is not lost. Its button, Escape and the article's menu close it.
 */
export function CommentsPanel({
  article,
  onClose,
}: {
  article: Article;
  onClose(): void;
}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    // The top layer, over the page and its other articles. A browser without popovers shows the
    // panel as the fixed box its styles make it.
    panel.current?.showPopover?.();
    // The whole article on the screen, so the panel has it to float beside.
    document
      .querySelector(".news-article[data-commenting]")
      ?.scrollIntoView?.({ block: "nearest" });
    panel.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <aside
      ref={panel}
      popover="manual"
      tabIndex={-1}
      aria-label={`Comments on ${article.title}`}
      className="news-comments"
    >
      <header className="flex items-start gap-3 border-b border-(--news-rule) py-3 pr-2 pl-4">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-mono text-[0.6875rem] tracking-[0.08em] text-(--news-accent) uppercase">
            Comments
          </span>
          <span className="line-clamp-2 font-serif leading-[1.2] font-bold text-balance">
            {article.title}
          </span>
        </div>
        <button
          type="button"
          aria-label="Close comments"
          className="flex size-8 shrink-0 items-center justify-center rounded-full outline-offset-2 outline-(--news-accent) hover:bg-(--news-tint) focus-visible:outline-2"
          onClick={onClose}
        >
          <XIcon aria-hidden className="size-4" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <Comments
          channelId={commentsChannel(article.id)}
          name={article.title}
          topic={articleTopic(article)}
        />
      </div>
    </aside>
  );
}
