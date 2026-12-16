import { LoaderCircleIcon } from "lucide-react";
import type { ReactNode } from "react";
import { botAvatar, Squishmoji, useChats } from "stelisjs/react";
import { useActivity } from "./activityStore.ts";
import {
  postings,
  runningNow,
  type Place,
  type Posting,
  type Running,
} from "./attention.ts";
import { whenPosted } from "../../../ui/botdesk/when.ts";
import { useFeedCommands } from "./feedStore.ts";

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-1">
      <h2 className="px-2 pb-1 text-[13px] leading-[18px] font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </h2>
      <ul className="flex flex-col gap-0.5">{children}</ul>
    </section>
  );
}

function Item({
  place,
  bot,
  label,
  children,
}: {
  place: Place;
  bot?: string;
  label: string;
  children: ReactNode;
}) {
  const instance = useChats((chats) =>
    bot === undefined ? undefined : chats.instances[bot],
  );
  const { OpenConversation } = useFeedCommands();
  return (
    <li>
      <button
        type="button"
        title={label}
        className="flex w-full items-center gap-3 rounded-[12px] px-2 py-1.5 text-left hover:bg-accent"
        onClick={() => OpenConversation(place)}
      >
        <Squishmoji
          {...botAvatar(bot ?? place.channel, instance?.avatar)}
          size="32px"
          className="shrink-0"
        />
        <span className="flex min-w-0 flex-1 flex-col">{children}</span>
      </button>
    </li>
  );
}

function PostingItem({ posting }: { posting: Posting }) {
  return (
    <Item
      place={posting}
      bot={posting.bot}
      label={`${posting.headline}: ${posting.snippet}`}
    >
      <span className="flex items-baseline gap-2">
        <span className="truncate text-[15px] leading-5">
          {posting.headline}
        </span>
        <time
          dateTime={posting.saidAt}
          title={new Date(posting.saidAt).toLocaleString()}
          className="ml-auto shrink-0 text-[13px] leading-[18px] text-muted-foreground"
        >
          {whenPosted(posting.saidAt)}
        </time>
      </span>
      <span className="truncate text-[13px] leading-[18px] text-muted-foreground">
        {posting.snippet}
      </span>
    </Item>
  );
}

function RunningItem({ running }: { running: Running }) {
  const name = useChats((chats) =>
    running.bot === undefined ? undefined : chats.instances[running.bot]?.name,
  );
  const title = running.title ?? name ?? "A bot";
  return (
    <Item place={running} bot={running.bot} label={title}>
      <span className="truncate text-[15px] leading-5">{title}</span>
      <span className="flex items-center gap-1 text-[13px] leading-[18px] text-amber-600">
        <LoaderCircleIcon aria-hidden className="size-3 shrink-0 animate-spin" />
        <span className="truncate">
          {[name, running.activity ?? "working"].filter(Boolean).join(" · ")}
        </span>
      </span>
    </Item>
  );
}

/** The outline of three rows, under a line saying what will be listed there. */
function NothingSaid() {
  return (
    <>
      <li className="px-2 pb-1 text-[13px] leading-[18px] text-muted-foreground">
        What you and your bots say shows up here.
      </li>
      {["w-32", "w-24", "w-28"].map((width, index) => (
        <li
          key={index}
          aria-hidden
          className="flex items-center gap-3 px-2 py-1.5"
          style={{ opacity: 1 - index * 0.3 }}
        >
          <span className="size-8 shrink-0 rounded-full bg-foreground/[0.07]" />
          <span className="flex flex-col gap-2">
            <span
              className={`h-2.5 rounded-full bg-foreground/[0.07] ${width}`}
            />
            <span className="h-2 w-40 rounded-full bg-foreground/[0.07]" />
          </span>
        </li>
      ))}
    </>
  );
}

/** The home page's column of sessions still running and the latest thing said in each conversation. */
export function Attention() {
  const chats = useChats((state) => state);
  const latest = useActivity((activity) => activity.latest);
  const activity = postings(chats, latest);
  const running = runningNow(chats);
  return (
    <aside className="flex flex-col gap-6">
      {running.length > 0 && (
        <Section title="Running now">
          {running.map((each) => (
            <RunningItem key={each.runId} running={each} />
          ))}
        </Section>
      )}
      <Section title="Activity">
        {activity.length === 0 ? (
          <NothingSaid />
        ) : (
          activity.map((each) => (
            <PostingItem key={each.channel} posting={each} />
          ))
        )}
      </Section>
    </aside>
  );
}
