import { ArrowUpRightIcon, MessageCircleIcon } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Comments, useChats, type Chats } from "stelisjs/react";
import type { Edition } from "../projection.ts";
import {
  articleTopic,
  commentsChannel,
  inOrder,
  type Article,
} from "../schema.ts";
import { cn } from "../../../ui/botbook/lib/utils.ts";
import { linkTo, type Route } from "../../../ui/botbook/route.ts";
import { Database } from "./Database.tsx";
import { useNews } from "./newsStore.ts";
import "./news.css";

/** How many articles sit in the row under the lead. */
const TOP_STORIES = 3;

/** The tables the bots keep for the page. */
const DATABASE: Route = { page: "news", view: "database" };

function NoNews() {
  return (
    <section className="mx-auto mt-[20vh] flex max-w-md flex-col items-center gap-3 px-6 text-center">
      <h1 className="text-base font-medium">No news yet</h1>
      <p className="text-muted-foreground">
        A bot that uses the news app publishes its articles here.
      </p>
      <a {...linkTo(DATABASE)} className="font-medium hover:underline">
        Database
      </a>
    </section>
  );
}

/**
 * An article's picture, cropped to the box its class gives it. A picture may not load: the box
 * is then dotted, so the article keeps its place in the page.
 */
function Picture({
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

/** A band of dots across the page, which closes the part above it. */
function Band({ className }: { className?: string }) {
  return <div aria-hidden className={cn("news-dots h-2", className)} />;
}

/** The words over a part of the page, in the accent, with a line from them to the page's edge. */
const LABEL =
  "flex items-center gap-3 text-lg font-bold text-(--news-accent) after:h-px after:flex-1 after:bg-(--news-accent)";

const SUMMARY = "text-pretty text-(--news-muted)";

/**
 * An article's headline, which opens the original article outside Botbook. The link reaches over
 * the whole article, so the picture and the summary open it too; the article is `relative` for
 * that.
 */
function Headline({
  article: { title, link },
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
      <a
        href={link}
        target="_blank"
        rel="noreferrer"
        className="decoration-(--news-accent) decoration-2 underline-offset-4 outline-offset-2 outline-(--news-accent) after:absolute after:inset-0 hover:underline focus-visible:outline-2"
      >
        {title}
      </a>
    </Heading>
  );
}

/** The site the original article is on, as its address names it. */
const siteOf = (link: string) =>
  URL.parse(link)?.hostname.replace(/^www\./, "") ?? "";

/** How many comments the channel holds: what you and the bots said there. */
const commentsIn = ({ chats }: Chats, channel: string) =>
  (chats[channel] ?? []).filter(
    ({ from, notice }) =>
      (from === "user" || from === "bot") && notice === undefined,
  ).length;

/**
 * What is under an article's text: the button that shows or hides its comments and says how many
 * it has, and the site its headline opens.
 */
function Footer({
  article: { id, title, link },
  open,
  onToggle,
}: {
  article: Article;
  open: boolean;
  onToggle(): void;
}) {
  const count = useChats((chats) => commentsIn(chats, commentsChannel(id)));
  return (
    <footer className="flex flex-wrap items-center gap-x-3 text-(--news-muted)">
      <button
        type="button"
        aria-label={`Comments on ${title}`}
        aria-expanded={open}
        // Over the headline's link, which reaches across the article.
        className="relative z-1 -ml-2 inline-flex min-h-8 items-center gap-1.5 rounded-sm px-2 text-[0.8125rem] font-medium outline-offset-2 outline-(--news-accent) hover:text-(--news-accent) focus-visible:outline-2 aria-expanded:text-(--news-accent)"
        onClick={onToggle}
      >
        <MessageCircleIcon aria-hidden className="size-4 shrink-0" />
        {count === 0
          ? "Comment"
          : `${count} ${count === 1 ? "comment" : "comments"}`}
      </button>
      <span className="inline-flex min-w-0 items-center gap-0.5 font-mono text-[0.6875rem] tracking-[0.06em] uppercase">
        <span className="truncate">{siteOf(link)}</span>
        <ArrowUpRightIcon aria-hidden className="size-3.5 shrink-0" />
      </span>
    </footer>
  );
}

/**
 * An article's comments under it, in the page. They are a public channel with the article's id
 * in its own, which the chat opens on the first comment. A bot joins when a comment mentions it.
 */
function ArticleComments({
  article,
  className,
}: {
  article: Article;
  className?: string;
}) {
  return (
    <section
      aria-label={`Comments on ${article.title}`}
      // Over the headline's link: a click among the comments opens nothing.
      className={cn(
        "relative z-1 border-t border-(--news-rule) bg-(--news-paper) pt-4",
        className,
      )}
    >
      <Comments
        channelId={commentsChannel(article.id)}
        name={article.title}
        topic={articleTopic(article)}
      />
    </section>
  );
}

/** The first article: its picture beside the headline when the page is wide, above it when not. */
function Lead({ article }: { article: Article }) {
  const [commenting, setCommenting] = useState(false);
  return (
    <article className="relative grid gap-x-8 gap-y-5 @3xl:grid-cols-[7fr_5fr]">
      <Picture article={article} lead className="aspect-video" />
      <div className="flex flex-col gap-3 self-center">
        <Headline
          article={article}
          as="h2"
          className="text-[clamp(1.75rem,1.1rem+2.4cqi,3rem)] leading-[1.08]"
        />
        <p className={cn(SUMMARY, "text-[1.0625rem] leading-[1.5]")}>
          {article.description}
        </p>
        <Footer
          article={article}
          open={commenting}
          onToggle={() => setCommenting(!commenting)}
        />
      </div>
      {commenting && (
        <ArticleComments article={article} className="col-span-full" />
      )}
    </article>
  );
}

/**
 * An article of the row under the lead. Its picture is over the text in a narrow column, and
 * beside it when the article has the page's width to itself.
 */
function TopStory({ article }: { article: Article }) {
  const [commenting, setCommenting] = useState(false);
  return (
    <div className="@container">
      <article className="relative grid gap-x-6 gap-y-3 @xl:grid-cols-[2fr_3fr]">
        <Picture article={article} className="aspect-video" />
        <div className="flex flex-col gap-1.5">
          <Headline
            article={article}
            as="h3"
            className="text-[1.375rem] leading-[1.15]"
          />
          <p className={cn(SUMMARY, "line-clamp-4 text-[0.9375rem] leading-[1.45]")}>
            {article.description}
          </p>
          <Footer
            article={article}
            open={commenting}
            onToggle={() => setCommenting(!commenting)}
          />
        </div>
        {commenting && (
          <ArticleComments article={article} className="col-span-full" />
        )}
      </article>
    </div>
  );
}

/** An article below the top stories: a line of the list, its picture small beside it. */
function Story({ article }: { article: Article }) {
  const [commenting, setCommenting] = useState(false);
  return (
    <article className="relative border-b border-dotted border-(--news-ink)/40 py-5">
      <div className="flex items-start gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Headline article={article} as="h3" className="text-lg leading-[1.2]" />
          <p className={cn(SUMMARY, "line-clamp-3 leading-[1.45]")}>
            {article.description}
          </p>
          <Footer
            article={article}
            open={commenting}
            onToggle={() => setCommenting(!commenting)}
          />
        </div>
        <Picture article={article} className="aspect-[4/3] w-32 shrink-0" />
      </div>
      {commenting && <ArticleComments article={article} className="mt-3" />}
    </article>
  );
}

/** A part of the page under its name. */
function Part({
  name,
  className,
  children,
}: {
  name: string;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6">
      <h2 id={id} className={LABEL}>
        {name}
      </h2>
      <div className={className}>{children}</div>
    </section>
  );
}

/** The day of the edition, in full, as a newspaper's dateline has it. */
const dateline = (publishedAt: string) =>
  new Date(publishedAt).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/** The page's name over the day of the edition, with the link to the page's database beside the day. */
function Masthead({ edition: { publishedAt } }: { edition: Edition }) {
  return (
    <header className="flex flex-col">
      <h1 className="self-center pb-4 font-serif text-[clamp(3rem,2rem+5cqi,5rem)] leading-none font-bold tracking-[-0.03em] text-(--news-accent)">
        News
      </h1>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-x-3 border-t border-(--news-ink) py-2.5 font-mono text-xs tracking-[0.08em] text-(--news-muted) uppercase">
        <time
          dateTime={publishedAt}
          title={new Date(publishedAt).toLocaleString()}
          className="col-start-2 text-center"
        >
          {dateline(publishedAt)}
        </time>
        <a
          {...linkTo(DATABASE)}
          className="justify-self-end outline-offset-2 outline-(--news-accent) hover:text-(--news-accent) focus-visible:outline-2"
        >
          Database
        </a>
      </div>
      <Band />
    </header>
  );
}

/** An edition as a news site lays it out: the lead, a row of top stories, then the rest. */
function EditionPage({ edition }: { edition: Edition }) {
  const [lead, ...rest] = inOrder(edition.articles);
  const top = rest.slice(0, TOP_STORIES);
  const more = rest.slice(TOP_STORIES);
  return (
    <main className="news h-full overflow-y-auto bg-(--news-paper) text-(--news-ink)">
      <div className="mx-auto max-w-6xl px-6 pt-8 pb-24 @container">
        <div className="flex flex-col gap-10">
          <Masthead edition={edition} />
          {lead !== undefined && <Lead article={lead} />}
          {top.length > 0 && (
            <>
              <Band />
              <Part
                name="Top stories"
                className="grid gap-8 @3xl:auto-cols-fr @3xl:grid-flow-col"
              >
                {top.map((article) => (
                  <TopStory key={article.id} article={article} />
                ))}
              </Part>
            </>
          )}
          {more.length > 0 && (
            <>
              <Band />
              <Part
                name="More news"
                className="-mt-5 grid gap-x-10 @3xl:grid-cols-2"
              >
                {more.map((article) => (
                  <Story key={article.id} article={article} />
                ))}
              </Part>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

/** The front page, or the page's database when the route asks for it. */
export function News({
  route = { page: "news" },
}: {
  route?: Extract<Route, { page: "news" }>;
}) {
  return "view" in route ? <Database open={route.table} /> : <FrontPage />;
}

function FrontPage() {
  const edition = useNews((page) => page.edition);
  if (edition === undefined) {
    return null;
  }
  if (edition === null) {
    return (
      <main className="h-full overflow-y-auto">
        <NoNews />
      </main>
    );
  }
  return <EditionPage edition={edition} />;
}
