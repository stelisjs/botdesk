import {
  EllipsisIcon,
  GlobeIcon,
  PanelLeftCloseIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useState } from "react";
import type { Followed } from "../projection.ts";
import { siteOf } from "../sources.ts";
import { Button } from "../../../ui/botdesk/components/ui/button.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../../ui/botdesk/components/ui/dropdown-menu.tsx";
import { cn } from "../../../ui/botdesk/lib/utils.ts";
import { linkTo } from "../../../ui/botdesk/route.ts";
import { RemoveSource, SourceForm } from "./SourceForm.tsx";

/** The sidebar's id, which the button that hides it names. */
const SOURCES_ID = "news-sources";

const HEADING =
  "text-[13px] leading-[18px] font-semibold tracking-wide text-muted-foreground uppercase";

const ROW = "flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 hover:bg-accent";

/** What the user is doing to a source, in a dialog over the page. */
type Doing = { edit: Followed } | { remove: Followed } | "add" | undefined;

/**
 * The site's own icon, from the address every site keeps one at. A site that has none there, or
 * whose icon does not load, gets a globe.
 */
function Favicon({ url }: { url: string }) {
  const icon = URL.parse("/favicon.ico", url)?.href;
  const [failed, setFailed] = useState(false);
  if (icon === undefined || failed) {
    return (
      <GlobeIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
    );
  }
  return (
    <img
      src={icon}
      alt=""
      referrerPolicy="no-referrer"
      loading="lazy"
      className="size-4 shrink-0 rounded-[3px] object-contain"
      onError={() => setFailed(true)}
    />
  );
}

function SourceRow({
  source,
  current,
  onDo,
}: {
  source: Followed;
  current: boolean;
  onDo(doing: Doing): void;
}) {
  const { id, name, url } = source;
  const site = siteOf(url);
  return (
    <li className="group/source relative">
      <a
        {...linkTo({ page: "news", source: id })}
        aria-current={current ? "page" : undefined}
        className={cn(ROW, "pr-9", current && "bg-selected hover:bg-selected")}
      >
        <Favicon url={url} />
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{name}</span>
          {name !== site && (
            <span className="truncate text-xs text-muted-foreground">
              {site}
            </span>
          )}
        </span>
      </a>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Options for ${name}`}
          className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground opacity-0 group-focus-within/source:opacity-100 group-hover/source:opacity-100 hover:bg-foreground/10 hover:text-foreground focus-visible:outline-2 data-popup-open:opacity-100 [@media(hover:none)]:opacity-100"
        >
          <EllipsisIcon aria-hidden className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto min-w-36">
          <DropdownMenuItem onClick={() => onDo({ edit: source })}>
            <PencilIcon />
            Name and layout
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => onDo({ remove: source })}
          >
            <Trash2Icon />
            Remove
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

/**
 * The left side of the News page: the sites the user follows, with the one that is open. The
 * user hides it to give the articles the page's width; `focusHide` puts the focus on the button
 * that does, for when the sidebar was just shown again from the keyboard.
 */
export function Sources({
  sources,
  open,
  onHide,
  focusHide = false,
}: {
  sources: Followed[];
  open?: string;
  onHide(): void;
  focusHide?: boolean;
}) {
  const [doing, setDoing] = useState<Doing>();
  return (
    <aside id={SOURCES_ID} className="flex h-full w-60 shrink-0 flex-col gap-5 overflow-y-auto border-r border-border px-2 py-4">
      <nav aria-label="Sources" className="flex flex-col gap-1">
        <div className="flex items-center justify-between pr-1 pl-2.5">
          <h2 className={cn(HEADING, "mr-auto")}>Sources</h2>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Add a source"
            onClick={() => setDoing("add")}
          >
            <PlusIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Hide sources"
            aria-expanded
            aria-controls={SOURCES_ID}
            autoFocus={focusHide}
            onClick={onHide}
          >
            <PanelLeftCloseIcon />
          </Button>
        </div>
        {sources.length === 0 ? (
          <p className="px-2.5 py-1 text-muted-foreground">
            No site yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {sources.map((source) => (
              <SourceRow
                key={source.id}
                source={source}
                current={source.id === open}
                onDo={setDoing}
              />
            ))}
          </ul>
        )}
      </nav>
      {doing === "add" && <SourceForm onClose={() => setDoing(undefined)} />}
      {typeof doing === "object" && "edit" in doing && (
        <SourceForm source={doing.edit} onClose={() => setDoing(undefined)} />
      )}
      {typeof doing === "object" && "remove" in doing && (
        <RemoveSource
          source={doing.remove}
          onClose={() => setDoing(undefined)}
        />
      )}
    </aside>
  );
}
