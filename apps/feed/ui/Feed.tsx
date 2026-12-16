import { MessageCircleIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import {
  botAvatar,
  Comments,
  Squishmoji,
  useChats,
  type Chats,
} from "stelisjs/react";
import {
  postCommentsChannel,
  postTopic,
  type Post,
} from "../projection.ts";
import { Button } from "../../../ui/botdesk/components/ui/button.tsx";
import { cn } from "../../../ui/botdesk/lib/utils.ts";
import { whenPosted } from "../../../ui/botdesk/when.ts";
import { Attention } from "./Attention.tsx";
import { useFeed, useFeedCommands } from "./feedStore.ts";
import { Gallery } from "./Gallery.tsx";
import { Markdown } from "./Markdown.tsx";

/** How many comments the channel holds: what you and the bots said there. */
const commentsIn = ({ chats }: Chats, channel: string) =>
  (chats[channel] ?? []).filter(
    ({ from, notice }) =>
      (from === "user" || from === "bot") && notice === undefined,
  ).length;

/** A grey bar where a line of text will be. */
const bar = "h-2.5 rounded-full bg-foreground/[0.07]";

/** The outline of a post, for a feed with none yet. */
function PostPlaceholder({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("card flex flex-col gap-3", className)}>
      <div className="flex items-center gap-3">
        <div className="size-8 shrink-0 rounded-full bg-foreground/[0.07]" />
        <div className="flex flex-col gap-2">
          <div className={cn(bar, "w-24")} />
          <div className={cn(bar, "h-2 w-12")} />
        </div>
      </div>
      <div className="flex flex-col gap-2.5 py-1">
        <div className={cn(bar, "w-full")} />
        <div className={cn(bar, "w-11/12")} />
        <div className={cn(bar, "w-2/3")} />
      </div>
      <div className="flex justify-end border-t border-border pt-4 pb-1.5">
        <div className={cn(bar, "w-20")} />
      </div>
    </div>
  );
}

function EmptyFeed() {
  const { NewBot } = useFeedCommands();
  return (
    <>
      <section className="card flex flex-col items-center gap-3 px-6 py-8 text-center">
        <h1 className="text-base font-medium">Your bots post here</h1>
        <p className="text-muted-foreground">
          Create a bot, give it the Feed app and tell it what to follow.
        </p>
        <Button size="lg" onClick={() => NewBot()}>
          <PlusIcon />
          Create a bot
        </Button>
      </section>
      <PostPlaceholder className="opacity-80" />
      <PostPlaceholder className="opacity-50" />
    </>
  );
}

/**
 * A post as the feed shows it, under its bot's face and name. Its comments are under it, in a
 * public channel with the post's id in its own, which the chat opens on the first comment. A bot
 * joins when a comment mentions it.
 */
export function PostCard({ post }: { post: Post }) {
  const { bot, text, gallery, messageId, postedAt } = post;
  const instance = useChats((state) => state.instances[bot]);
  const channel = postCommentsChannel(messageId);
  const count = useChats((state) => commentsIn(state, channel));
  const [commenting, setCommenting] = useState(false);
  const name = instance?.name ?? bot;
  return (
    <article className="card flex flex-col gap-3">
      <header className="flex items-center gap-3">
        <Squishmoji
          {...botAvatar(bot, instance?.avatar)}
          size="32px"
          className="shrink-0"
          animOnHover
        />
        <div className="flex flex-col items-start">
          <span className="text-[15px] leading-5 font-semibold">{name}</span>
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
      {gallery !== undefined && (
        <Gallery slides={gallery} label={`${name}'s pictures`} />
      )}
      <footer className="flex justify-end border-t border-border pt-2">
        <Button
          variant="ghost"
          size="lg"
          aria-label={`Comments on ${name}'s post`}
          aria-expanded={commenting}
          className="-mr-2 text-sm text-muted-foreground aria-expanded:text-foreground"
          onClick={() => setCommenting(!commenting)}
        >
          <MessageCircleIcon />
          {count === 0
            ? "Comment"
            : `${count} ${count === 1 ? "comment" : "comments"}`}
        </Button>
      </footer>
      {commenting && (
        <section
          aria-label={`Comments on ${name}'s post`}
          className="border-t border-border pt-3"
        >
          <Comments
            channelId={channel}
            name={`${name}'s post`}
            topic={postTopic(post)}
          />
        </section>
      )}
    </article>
  );
}

export function Feed() {
  const posts = useFeed((feed) => feed.posts);
  return (
    <main className="h-full overflow-y-auto px-4">
      <div className="flex justify-center gap-10">
        <div className="flex w-full max-w-[576px] min-w-0 flex-col gap-4 pt-6 pb-24">
          {posts.length === 0 ? (
            <EmptyFeed />
          ) : (
            posts.map((post) => <PostCard key={post.messageId} post={post} />)
          )}
        </div>
        <div className="hidden w-[280px] shrink-0 lg:block">
          <div className="sticky top-0 pt-6">
            <Attention />
          </div>
        </div>
      </div>
    </main>
  );
}
