import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { botAvatar, Squishmoji, useChats, type Chats } from "stelisjs/react";
import { folderOf } from "../../bots/folders.ts";
import { BotApps } from "./BotApps.tsx";
import { BotFiles } from "./BotFiles.tsx";
import { Button } from "./components/ui/button.tsx";
import { PostCard } from "./Feed.tsx";
import { cn } from "./lib/utils.ts";
import { useProfile, useProfileCommands } from "./profileStore.ts";
import { BOT_TABS, linkTo, type BotTab } from "./route.ts";
import { useStore } from "./store.ts";

export type Bot = Chats["instances"][string];

const TAB_LABELS: Record<BotTab, string> = {
  posts: "Posts",
  apps: "Apps",
  files: "Files",
};

/** The bot's model and effort, such as "sonnet · medium". */
const settingsOf = ({ config }: Bot) =>
  [config["model"], config["effort"]]
    .filter((value) => typeof value === "string" && value !== "")
    .join(" · ");

/** The instructions, cut at three lines with Show more. */
function Instructions({ text }: { text: string }) {
  const paragraph = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => {
    const element = paragraph.current;
    if (element === null || open) {
      return;
    }
    const measure = () =>
      setCut(element.scrollHeight > element.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, open]);
  return (
    <div className="flex flex-col items-start gap-1">
      <p
        ref={paragraph}
        className={cn(
          "text-[15px] leading-6 whitespace-pre-wrap",
          !open && "line-clamp-3",
        )}
      >
        {text}
      </p>
      {(cut || open) && (
        <button
          type="button"
          className="cursor-pointer font-medium text-muted-foreground hover:text-foreground"
          onClick={() => setOpen(!open)}
        >
          {open ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
}

const PAGE_WIDTH = "mx-auto w-full max-w-[952px] px-4";

/** The band across the top: face and name, Message, and the tabs. */
function Header({ bot, tab }: { bot: Bot; tab: BotTab }) {
  const { id, name, avatar } = bot;
  const direct = useChats((chats) => chats.direct[id]);
  const refused = useProfile((page) => page.refused.profile);
  const { MessageBot } = useProfileCommands();
  const settings = settingsOf(bot);
  return (
    <header aria-label={name} className="border-b">
      <div className={PAGE_WIDTH}>
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3 pt-6 pb-4">
          <Squishmoji
            {...botAvatar(id, avatar)}
            size="112px"
            className="outline-shape shrink-0"
          />
          <div className="min-w-0 flex-1 pb-1">
            <h1 className="truncate text-[28px] leading-9 font-bold">{name}</h1>
            {settings !== "" && (
              <p className="text-[15px] text-muted-foreground">{settings}</p>
            )}
          </div>
          <div className="flex shrink-0 gap-2 pb-1">
            <Button
              size="lg"
              onClick={() =>
                MessageBot(
                  direct === undefined
                    ? { bot: id }
                    : { bot: id, channel: direct },
                )
              }
            >
              Message
            </Button>
          </div>
        </div>
        {refused !== undefined && (
          <p role="alert" className="pb-3 text-destructive">
            {refused}
          </p>
        )}
        <nav
          aria-label={`${name}'s page`}
          className="flex gap-2"
        >
          {BOT_TABS.map((each) => (
            <a
              key={each}
              {...linkTo({ page: "bots", bot: id, tab: each })}
              aria-current={each === tab ? "page" : undefined}
              className={cn(
                "border-b-2 px-3 py-3 text-[15px] font-semibold",
                each === tab
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {TAB_LABELS[each]}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

/** What starts a trigger: its schedule, or its event with the values the event must have. */
function startsOn(on: Bot["triggers"][number]["on"]) {
  if ("schedule" in on) {
    return on.schedule;
  }
  const where = Object.entries(on.where ?? {});
  return where.length === 0
    ? on.event
    : `${on.event} (${where.map(([field, value]) => `${field}: ${String(value)}`).join(", ")})`;
}

/** What starts the bot without a message from the user, as the bot set it. The bot's form removes one. */
function Triggers({ triggers }: { triggers: Bot["triggers"] }) {
  return (
    <section
      aria-label="Triggers"
      className="flex flex-col gap-2 border-t border-border pt-3"
    >
      <h3 className="font-semibold">Starts on its own</h3>
      <ul className="flex flex-col gap-2">
        {triggers.map(({ name, on, message, paused }) => (
          <li key={name} className="flex flex-col">
            <span className="font-medium">
              {startsOn(on)}
              {paused && (
                <span className="font-normal text-destructive"> · paused</span>
              )}
            </span>
            <span className="line-clamp-3 text-muted-foreground" title={message}>
              {message}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The card beside the tab: the bot's instructions and settings. */
function About({ bot }: { bot: Bot }) {
  const { id, prompt, plugins, config, triggers } = bot;
  const folder = useChats((chats) => folderOf(chats, id));
  const details: [string, string | undefined][] = [
    ["Model", typeof config["model"] === "string" ? config["model"] : undefined],
    ["Effort", typeof config["effort"] === "string" ? config["effort"] : undefined],
    ["Apps", plugins.length > 0 ? plugins.join(", ") : "None"],
    ["Folder", folder],
  ];
  return (
    <section
      aria-label="About"
      className="card flex flex-col gap-3 lg:sticky lg:top-6"
    >
      <h2 className="text-[17px] leading-6 font-semibold">About</h2>
      {prompt !== undefined && prompt.trim() !== "" && (
        <Instructions text={prompt} />
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-border pt-3">
        {details.map(
          ([label, value]) =>
            value !== undefined && (
              <Fragment key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="min-w-0 truncate" title={value}>
                  {value}
                </dd>
              </Fragment>
            ),
        )}
      </dl>
      {triggers.length > 0 && <Triggers triggers={triggers} />}
    </section>
  );
}

function BotPosts({ bot }: { bot: Bot }) {
  const all = useStore((feed) => feed.posts);
  const posts = all.filter((post) => post.bot === bot.id);
  if (posts.length === 0) {
    return (
      <p className="card text-center text-muted-foreground">
        {bot.name} has not posted yet.
      </p>
    );
  }
  return posts.map((post) => <PostCard key={post.messageId} post={post} />);
}

function NoBot() {
  return (
    <section className="mt-[20vh] flex flex-col items-center gap-3 text-center">
      <h1 className="text-base font-medium">There is no bot here</h1>
      <a
        {...linkTo({ page: "bots" })}
        className="text-muted-foreground underline hover:text-foreground"
      >
        See all bots
      </a>
    </section>
  );
}

/** A bot's page: the header across the top, About on the left and the open tab's cards on the right. */
export function Profile({ bot: id, tab }: { bot: string; tab: BotTab }) {
  const bot = useChats((chats) => chats.instances[id]);
  if (bot === undefined) {
    return (
      <main className="h-full overflow-y-auto px-4">
        <NoBot />
      </main>
    );
  }
  return (
    <main className="h-full overflow-y-auto">
      <Header bot={bot} tab={tab} />
      <div
        className={cn(
          PAGE_WIDTH,
          "flex flex-col gap-4 pt-4 pb-24 lg:flex-row lg:items-start",
        )}
      >
        <aside className="w-full lg:w-[360px] lg:shrink-0">
          <About bot={bot} />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {tab === "posts" && <BotPosts bot={bot} />}
          {tab === "apps" && <BotApps bot={bot} />}
          {tab === "files" && <BotFiles bot={bot} />}
        </div>
      </div>
    </main>
  );
}
