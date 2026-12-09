import { MessageCircleIcon } from "lucide-react";
import { botAvatar, Squishmoji, useChats, type Chats } from "stelisjs/react";
import type { Post } from "../../projections/feed.ts";
import { Button } from "./components/ui/button.tsx";
import { Markdown } from "./Markdown.tsx";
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

function PostCard({ post }: { post: Post }) {
  const { bot, text, channelId, messageId, postedAt } = post;
  const instance = useChats((state) => state.instances[bot]);
  const direct = useChats((state) => state.direct[bot]) ?? channelId;
  const replies = useChats((state) => repliesTo(state, channelId, messageId));
  const { OpenThread, OpenDirectMessage } = useCommands();
  const name = instance?.name ?? bot;
  const openDirect = () => OpenDirectMessage({ channel: direct });
  return (
    <article className="grid gap-2 rounded-xl bg-card p-4">
      <header className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`${name}'s direct message`}
          className="size-8 cursor-pointer"
          onClick={openDirect}
        >
          <Squishmoji
            {...botAvatar(bot, instance?.avatar)}
            size="100%"
            className="shrink-0"
            animOnHover
          />
        </button>
        <button
          type="button"
          className="cursor-pointer font-medium hover:underline"
          onClick={openDirect}
        >
          {name}
        </button>
        <span aria-hidden className="text-muted-foreground">
          ·
        </span>
        <time
          dateTime={postedAt}
          title={new Date(postedAt).toLocaleString()}
          className="text-muted-foreground"
        >
          {whenPosted(postedAt)}
        </time>
      </header>
      <Markdown text={text} />
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 justify-self-start text-muted-foreground"
        onClick={() => OpenThread({ channel: channelId, thread: messageId })}
      >
        <MessageCircleIcon />
        {replies === 0
          ? "Reply"
          : `${replies} ${replies === 1 ? "reply" : "replies"}`}
      </Button>
    </article>
  );
}

export function Feed() {
  const posts = useStore((feed) => feed.posts);
  return (
    <main className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-2xl flex-col gap-3 px-6 pt-8 pb-24">
        {posts.length === 0 ? (
          <EmptyFeed />
        ) : (
          posts.map((post) => <PostCard key={post.messageId} post={post} />)
        )}
      </div>
    </main>
  );
}
