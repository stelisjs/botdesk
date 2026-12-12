import { MessageCircleIcon } from "lucide-react";
import { useState } from "react";
import {
  botAvatar,
  Comments,
  Squishmoji,
  useChats,
  type Chats,
} from "stelisjs/react";
import { Button } from "../../../ui/botbook/components/ui/button.tsx";
import type { Edition } from "../projection.ts";
import {
  articleTopic,
  commentsChannel,
  inOrder,
  type Article,
} from "../schema.ts";
import { cn } from "../../../ui/botbook/lib/utils.ts";
import { useNews } from "./newsStore.ts";
import { linkTo } from "../../../ui/botbook/route.ts";
import { whenPosted } from "../../../ui/botbook/when.ts";

/** How many articles sit in the row under the lead, each with its picture. */
const TOP_STORIES = 3;

function NoNews() {
  return (
    <section className="mx-auto mt-[20vh] flex max-w-md flex-col items-center gap-3 px-6 text-center">
      <h1 className="text-base font-medium">No news yet</h1>
      <p className="text-muted-foreground">
        A bot that uses the news app publishes its articles here.
      </p>
    </section>
  );
}

/**
 * An article's picture, cropped to the box its class gives it. It shows nothing when the article
 * has no picture or the picture does not load, so the article lays out as one without.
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
  if (picture === undefined || failed) {
    return null;
  }
  return (
    <img
      src={picture}
      alt=""
      referrerPolicy="no-referrer"
      {...(lead ? { fetchPriority: "high" } : { loading: "lazy" })}
      className={cn("w-full bg-muted object-cover", className)}
      onError={() => setFailed(true)}
    />
  );
}

/** How many comments the channel holds: what you and the bots said there. */
const commentsIn = ({ chats }: Chats, channel: string) =>
  (chats[channel] ?? []).filter(
    ({ from, notice }) =>
      (from === "user" || from === "bot") && notice === undefined,
  ).length;

/** Shows or hides an article's comments, and says how many it has. */
function CommentsButton({
  article: { id, title },
  open,
  onToggle,
  className,
}: {
  article: Article;
  open: boolean;
  onToggle(): void;
  className?: string;
}) {
  const count = useChats((chats) => commentsIn(chats, commentsChannel(id)));
  return (
    <Button
      variant="ghost"
      size="lg"
      aria-label={`Comments on ${title}`}
      aria-expanded={open}
      className={cn("-ml-2.5 self-start text-sm text-muted-foreground", className)}
      onClick={onToggle}
    >
      <MessageCircleIcon />
      {count === 0
        ? "Comment"
        : `${count} ${count === 1 ? "comment" : "comments"}`}
    </Button>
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
      className={cn("border-t border-border", className)}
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
    <article className="card grid overflow-hidden p-0 @3xl:has-[>img]:grid-cols-[3fr_2fr]">
      <Picture article={article} lead className="aspect-video h-full" />
      <div className="flex flex-col justify-center gap-3 p-6">
        <h2 className="font-serif text-3xl leading-tight font-bold text-balance">
          {article.title}
        </h2>
        <p className="text-base leading-7 text-muted-foreground">
          {article.description}
        </p>
        <CommentsButton
          article={article}
          open={commenting}
          onToggle={() => setCommenting(!commenting)}
        />
      </div>
      {commenting && (
        <ArticleComments article={article} className="col-span-full p-6" />
      )}
    </article>
  );
}

function TopStory({ article }: { article: Article }) {
  const [commenting, setCommenting] = useState(false);
  return (
    <article className="card flex flex-col overflow-hidden p-0">
      <Picture article={article} className="aspect-video" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-serif text-lg leading-snug font-semibold text-balance">
          {article.title}
        </h3>
        <p className="line-clamp-4 text-muted-foreground">
          {article.description}
        </p>
        <CommentsButton
          article={article}
          open={commenting}
          onToggle={() => setCommenting(!commenting)}
          className="mt-auto -mb-1.5"
        />
      </div>
      {commenting && <ArticleComments article={article} className="p-4" />}
    </article>
  );
}

/** An article below the top stories: a line of the list, its picture small beside it. */
function Story({ article }: { article: Article }) {
  const [commenting, setCommenting] = useState(false);
  return (
    <article className="border-t border-border py-4">
      <div className="flex items-start gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="font-serif text-base leading-snug font-semibold">
            {article.title}
          </h3>
          <p className="line-clamp-3 text-muted-foreground">
            {article.description}
          </p>
          <CommentsButton
            article={article}
            open={commenting}
            onToggle={() => setCommenting(!commenting)}
          />
        </div>
        <Picture
          article={article}
          className="aspect-[4/3] w-28 shrink-0 rounded-lg"
        />
      </div>
      {commenting && (
        <ArticleComments article={article} className="mt-3 pt-3" />
      )}
    </article>
  );
}

function Publisher({ bot }: { bot: string }) {
  const instance = useChats((chats) => chats.instances[bot]);
  return (
    <a
      {...linkTo({ page: "bots", bot })}
      className="flex items-center gap-1.5 font-medium text-foreground hover:underline"
    >
      <Squishmoji
        {...botAvatar(bot, instance?.avatar)}
        size="1.25rem"
        className="shrink-0"
      />
      {instance?.name ?? bot}
    </a>
  );
}

function Masthead({ edition: { bot, publishedAt } }: { edition: Edition }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b-2 border-foreground pb-3">
      <h1 className="font-serif text-4xl leading-none font-bold">News</h1>
      <p className="flex items-center gap-1.5 text-muted-foreground">
        Published
        {bot !== undefined && (
          <>
            {" by "}
            <Publisher bot={bot} />
          </>
        )}
        <span aria-hidden>·</span>
        <time dateTime={publishedAt} title={new Date(publishedAt).toLocaleString()}>
          {whenPosted(publishedAt)}
        </time>
      </p>
    </header>
  );
}

export function News() {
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
  const [lead, ...rest] = inOrder(edition.articles);
  const top = rest.slice(0, TOP_STORIES);
  const more = rest.slice(TOP_STORIES);
  return (
    <main className="h-full overflow-y-auto px-6 pt-6 pb-24">
      <div className="@container mx-auto flex max-w-5xl flex-col gap-6">
        <Masthead edition={edition} />
        {lead !== undefined && <Lead article={lead} />}
        {top.length > 0 && (
          <section
            aria-label="Top stories"
            className="grid gap-4 @2xl:grid-cols-3"
          >
            {top.map((article) => (
              <TopStory key={article.id} article={article} />
            ))}
          </section>
        )}
        {more.length > 0 && (
          <section
            aria-label="More news"
            className="grid gap-x-8 @2xl:grid-cols-2"
          >
            {more.map((article) => (
              <Story key={article.id} article={article} />
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
