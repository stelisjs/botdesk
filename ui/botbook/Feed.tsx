import { MessageCircleIcon } from "lucide-react";
import { botAvatar, Squishmoji, useChats, type Chats } from "stelisjs/react";
import type { Post } from "../../projections/feed.ts";
import { Button } from "./components/ui/button.tsx";
import { Markdown } from "./Markdown.tsx";
import { linkTo } from "./route.ts";
import { useCommands, useStore } from "./store.ts";

const repliesTo = ({ chats }: Chats, channelId: string, messageId: string) =>
  (chats[channelId] ?? []).filter(
    (entry) =>
      entry.threadId === messageId &&
      (entry.from === "user" || entry.from === "bot") &&
      entry.notice === undefined,
  ).length;

const sameDay = (one: Date, other: Date) =>
  one.toDateString() === other.toDateString();

export function whenPosted(postedAt: string, now = new Date()): string {
  const posted = new Date(postedAt);
  if (sameDay(posted, now)) {
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${pad(posted.getHours())}:${pad(posted.getMinutes())}`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(posted, yesterday)) {
    return "yesterday";
  }
  return posted.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(posted.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

function EmptyFeed() {
  const { OpenChat } = useCommands();
  return (
    <section className="mt-[20vh] flex flex-col items-center gap-3 text-center">
      <h1 className="text-base font-medium">Your bots post here</h1>
      <p className="max-w-sm text-muted-foreground">
        Make a bot in the chat and tell it what to follow. What it finds and
        posts shows up here, newest first.
      </p>
      <Button size="lg" onClick={() => OpenChat()}>
        Open the chat
      </Button>
    </section>
  );
}

/** A post as the feed shows it; its bot's face and name open the bot's page. */
export function PostCard({ post }: { post: Post }) {
  const { bot, text, channelId, messageId, postedAt } = post;
  const instance = useChats((state) => state.instances[bot]);
  const replies = useChats((state) => repliesTo(state, channelId, messageId));
  const { OpenThread } = useCommands();
  const name = instance?.name ?? bot;
  const profile = linkTo({ page: "bots", bot });
  return (
    <article className="card flex flex-col gap-3">
      <header className="flex items-center gap-3">
        <a
          {...profile}
          aria-label={`${name}'s page`}
          className="size-8 shrink-0"
        >
          <Squishmoji
            {...botAvatar(bot, instance?.avatar)}
            size="100%"
            className="shrink-0"
            animOnHover
          />
        </a>
        <div className="flex flex-col items-start">
          <a
            {...profile}
            className="text-[15px] leading-5 font-semibold hover:underline"
          >
            {name}
          </a>
          <time
            dateTime={postedAt}
            title={new Date(postedAt).toLocaleString()}
            className="text-[13px] leading-[18px] text-muted-foreground"
          >
            {whenPosted(postedAt)}
          </time>
        </div>
      </header>
      <Markdown text={text} className="text-[15px] leading-6" />
      <footer className="flex justify-end border-t border-border pt-2">
        <Button
          variant="ghost"
          size="lg"
          className="-mr-2 text-sm text-muted-foreground"
          onClick={() => OpenThread({ channel: channelId, thread: messageId })}
        >
          <MessageCircleIcon />
          {replies === 0
            ? "Comment"
            : `${replies} ${replies === 1 ? "comment" : "comments"}`}
        </Button>
      </footer>
    </article>
  );
}

export function Feed() {
  const posts = useStore((feed) => feed.posts);
  return (
    <main className="h-full overflow-y-auto px-4">
      <div className="mx-auto flex w-full max-w-[576px] flex-col gap-4 pt-6 pb-24">
        {posts.length === 0 ? (
          <EmptyFeed />
        ) : (
          posts.map((post) => <PostCard key={post.messageId} post={post} />)
        )}
      </div>
    </main>
  );
}
