import {
  ArrowUpRightIcon,
  PanelLeftOpenIcon,
  PlusIcon,
  RefreshCwIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { botAvatar, Squishmoji, useChats } from "stelisjs/react";
import type { Role } from "../bots.ts";
import type { Edition, Followed } from "../projection.ts";
import { inOrder, type Article } from "../schema.ts";
import { siteOf } from "../sources.ts";
import { Button } from "../../../ui/botdesk/components/ui/button.tsx";
import { linkTo, navigate, type Route } from "../../../ui/botdesk/route.ts";
import { CommentingContext } from "./commenting.ts";
import { CommentsPanel } from "./CommentsPanel.tsx";
import { Database } from "./Database.tsx";
import { LAYOUTS } from "./layouts/index.ts";
import { Band } from "./layouts/parts.tsx";
import { useNews, useNewsCommands } from "./newsStore.ts";
import { SourceForm } from "./SourceForm.tsx";
import { Sources } from "./Sources.tsx";
import { useWork, type Work } from "./working.ts";
import "./news.css";

/** What the page says before the user follows a site. */
function NoSources() {
  const [adding, setAdding] = useState(false);
  return (
    <main className="h-full overflow-y-auto">
      <section className="mx-auto mt-[20vh] flex max-w-md flex-col items-center gap-3 px-6 text-center">
        <h1 className="text-base font-medium">Follow a site</h1>
        <p className="text-muted-foreground">
          Add the sites whose news you read. The News Reader opens each one, and
          the News Editor publishes its news here with headlines that say what
          happened.
        </p>
        <Button size="lg" onClick={() => setAdding(true)}>
          <PlusIcon />
          Add a source
        </Button>
      </section>
      {adding && <SourceForm onClose={() => setAdding(false)} />}
    </main>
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

const LINK =
  "outline-offset-2 outline-(--news-accent) hover:text-(--news-accent) focus-visible:outline-2";

const SAYS: Record<Role, Record<Work["state"], string>> = {
  reader: { working: "Checking", failed: "Check failed" },
  editor: { working: "Publishing", failed: "Publishing failed" },
};

/** What a bot is doing for the source, with the bot's face. It opens the bot's conversation. */
function Status({ work: { role, bot, channel, state } }: { work: Work }) {
  const instance = useChats((chats) => chats.instances[bot]);
  return (
    <a
      {...linkTo({ page: "messages", channel })}
      title={`Open ${instance?.name ?? bot}`}
      className={`inline-flex items-center gap-1.5 ${state === "failed" ? "text-(--news-accent)" : "text-(--news-ink)"} ${LINK}`}
    >
      <Squishmoji
        {...botAvatar(bot, instance?.avatar)}
        size="20px"
        className="shrink-0"
        animWobble={state === "working"}
      />
      <span className="sr-only">{instance?.name ?? bot}: </span>
      {SAYS[role][state]}
    </a>
  );
}

/**
 * The button that has the News Reader read the site again. While a bot is at work on the source
 * the bot's status stands in its place, and a check that failed says so beside it.
 */
function CheckNow({ source }: { source: Followed }) {
  const { CheckSource } = useNewsCommands();
  const reader = useWork("reader", source.id);
  const editor = useWork("editor", source.id);
  const all = [reader, editor].filter((each) => each !== undefined);
  const work =
    all.find(({ state }) => state === "working") ??
    all.find(({ state }) => state === "failed");
  return (
    <div
      aria-live="polite"
      className="flex items-center gap-4 justify-self-end uppercase"
    >
      {work !== undefined && <Status work={work} />}
      {work?.state !== "working" && (
        <button
          type="button"
          disabled={CheckSource.isInFlight}
          className={`inline-flex items-center gap-1.5 uppercase disabled:text-(--news-muted) ${LINK}`}
          onClick={() => CheckSource({ id: source.id })}
        >
          <RefreshCwIcon aria-hidden className="size-3.5" />
          Check now
        </button>
      )}
    </div>
  );
}

/**
 * The source's name over a line with its site, the day its articles were published, and the
 * button that has the site read again or the bot that is at work on it.
 */
function Masthead({
  source,
  edition,
}: {
  source: Followed;
  edition?: Edition;
}) {
  const { CheckSource } = useNewsCommands();
  const refused = useNews((page) => page.refused);
  return (
    <header className="flex flex-col">
      <h1 className="self-center pb-4 text-center font-serif text-[clamp(2.5rem,1.5rem+5cqi,5rem)] leading-none font-bold tracking-[-0.03em] text-balance text-(--news-accent)">
        {source.name}
      </h1>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-x-3 border-t border-(--news-ink) py-2.5 font-mono text-xs tracking-[0.08em] text-(--news-muted) uppercase">
        <a
          href={source.url}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex min-w-0 items-center gap-0.5 justify-self-start ${LINK}`}
        >
          <span className="truncate">{siteOf(source.url)}</span>
          <ArrowUpRightIcon aria-hidden className="size-3.5 shrink-0" />
        </a>
        {edition === undefined ? (
          <span className="text-center">Not published yet</span>
        ) : (
          <time
            dateTime={edition.publishedAt}
            title={new Date(edition.publishedAt).toLocaleString()}
            className="text-center"
          >
            {dateline(edition.publishedAt)}
          </time>
        )}
        <CheckNow source={source} />
      </div>
      <Band />
      {CheckSource.status === "failed" && refused !== undefined && (
        <p role="alert" className="pt-3 text-center text-(--news-accent)">
          {refused}
        </p>
      )}
    </header>
  );
}

/** What a source's page says until its first articles are published. */
function NoEdition({ source }: { source: Followed }) {
  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-2 py-16 text-center">
      <h2 className="font-serif text-2xl font-bold">
        No news from {source.name} yet
      </h2>
      <p className="text-(--news-muted)">
        The News Reader opens the site and saves what it shows. The News Editor
        then writes the headlines and summaries again and publishes them here.
        That takes a few minutes.
      </p>
    </section>
  );
}

/**
 * A source's page: its masthead and its articles in the source's layout. One article's comments
 * are open at a time, in a panel that floats beside it.
 */
function SourcePage({
  source,
  edition,
}: {
  source: Followed;
  edition?: Edition;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const articles = useMemo(
    () => (edition === undefined ? [] : inOrder(edition.articles)),
    [edition],
  );
  const commenting = useMemo(
    () => ({
      open,
      toggle: ({ id }: Article) =>
        setOpen((current) => (current === id ? null : id)),
    }),
    [open],
  );
  // An article that left the page takes its panel with it.
  const commented = articles.find(({ id }) => id === open);
  const close = useCallback(() => {
    // Back to the button of the article's menu, where the comments were opened from.
    document
      .querySelector<HTMLElement>(
        ".news-article[data-commenting] > .news-options",
      )
      ?.focus();
    setOpen(null);
  }, []);
  const Layout = LAYOUTS[source.layout];
  return (
    <main className="news h-full overflow-y-auto bg-(--news-paper) text-(--news-ink)">
      <div className="@container mx-auto max-w-6xl px-6 pt-8 pb-24">
        <div className="flex flex-col gap-10">
          <Masthead source={source} edition={edition} />
          {edition === undefined ? (
            <NoEdition source={source} />
          ) : (
            <CommentingContext value={commenting}>
              <Layout articles={articles} />
            </CommentingContext>
          )}
        </div>
      </div>
      {commented !== undefined && (
        <CommentsPanel key={commented.id} article={commented} onClose={close} />
      )}
    </main>
  );
}

/** Where the browser keeps that the user hid the sidebar, so it stays hidden the next time. */
const HIDDEN_KEY = "botdesk.news.sources-hidden";

/** Whether the sidebar is hidden, and what hides or shows it. A browser with no storage forgets. */
function useSourcesHidden() {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(HIDDEN_KEY) === "1";
    } catch {
      return false;
    }
  });
  const hide = useCallback((next: boolean) => {
    setHidden(next);
    try {
      if (next) {
        localStorage.setItem(HIDDEN_KEY, "1");
      } else {
        localStorage.removeItem(HIDDEN_KEY);
      }
    } catch {
      // The sidebar is hidden for this visit only.
    }
  }, []);
  return [hidden, hide] as const;
}

/** The sources on the left, unless the user hid them, and the open one's articles beside them. */
function Page({ open }: { open?: string }) {
  const [hidden, hide] = useSourcesHidden();
  // The focus follows the sidebar once the user has hidden or shown it, not when the page opens.
  const toggled = useRef(false);
  const toggle = (next: boolean) => {
    toggled.current = true;
    hide(next);
  };
  const sources = useNews((page) => page.sources);
  const editions = useNews((page) => page.editions);
  // The address may name a source that was removed. The page then shows the first, at /news.
  const gone =
    open !== undefined &&
    sources !== undefined &&
    !sources.some(({ id }) => id === open);
  useEffect(() => {
    if (gone) {
      navigate({ page: "news" }, { replace: true });
    }
  }, [gone]);
  if (sources === undefined) {
    return null;
  }
  const source = sources.find(({ id }) => id === open) ?? sources[0];
  return (
    <div className="flex h-full">
      {!hidden && (
        <Sources
          sources={sources}
          open={source?.id}
          onHide={() => toggle(true)}
          focusHide={toggled.current}
        />
      )}
      <div className="relative h-full min-w-0 flex-1">
        {hidden && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Show sources"
            aria-expanded={false}
            autoFocus={toggled.current}
            // In the corner over the page, beside the masthead's name.
            className="absolute top-3 left-3 z-10"
            onClick={() => toggle(false)}
          >
            <PanelLeftOpenIcon />
          </Button>
        )}
        {source === undefined ? (
          <NoSources />
        ) : (
          <SourcePage
            key={source.id}
            source={source}
            edition={editions?.[source.id]}
          />
        )}
      </div>
    </div>
  );
}

/**
 * The News page. The tables the bots keep for it are at `/news/database`, which no link on the
 * page leads to: they are how the app works, not something to read.
 */
export function News({
  route = { page: "news" },
}: {
  route?: Extract<Route, { page: "news" }>;
}) {
  return "view" in route ? (
    <Database open={route.table} />
  ) : (
    <Page open={route.source} />
  );
}
