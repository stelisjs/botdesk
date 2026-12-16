import { useEffect, useId, useState } from "react";
import type { Followed } from "../projection.ts";
import { LAYOUTS, siteOf, sourceId, type Layout } from "../sources.ts";
import { Button } from "../../../ui/botdesk/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../ui/botdesk/components/ui/dialog.tsx";
import { Input } from "../../../ui/botdesk/components/ui/input.tsx";
import { cn } from "../../../ui/botdesk/lib/utils.ts";
import { navigate } from "../../../ui/botdesk/route.ts";
import { LAYOUT_INFO } from "./layouts/info.ts";
import { useNews, useNewsCommands } from "./newsStore.ts";

/** A grey bar where a line of text will be, and a darker box where a picture will. */
const LINE = "h-1 rounded-full bg-foreground/20";
const BOX = "rounded-[2px] bg-foreground/30";

/** A small drawing of a layout, for where the user picks one. */
function Sketch({ layout }: { layout: Layout }) {
  const frame = "flex h-16 w-full gap-1 rounded-md bg-muted p-1.5";
  switch (layout) {
    case "front-page":
      return (
        <div aria-hidden className={cn(frame, "flex-col")}>
          <div className="flex flex-1 gap-1">
            <div className={cn(BOX, "flex-[3]")} />
            <div className="flex flex-[2] flex-col justify-center gap-1">
              <div className={LINE} />
              <div className={cn(LINE, "w-2/3")} />
            </div>
          </div>
          <div className="flex h-3 gap-1">
            <div className={cn(BOX, "flex-1")} />
            <div className={cn(BOX, "flex-1")} />
            <div className={cn(BOX, "flex-1")} />
          </div>
        </div>
      );
    case "front-page-2":
      return (
        <div aria-hidden className={cn(frame, "flex-col")}>
          <div className={cn(LINE, "w-1/4 bg-foreground/40")} />
          <div className="flex flex-1 gap-1">
            <div className={cn(BOX, "flex-[3]")} />
            <div className="flex flex-[2] flex-col gap-1">
              <div className={cn(BOX, "flex-1")} />
              <div className={LINE} />
              <div className={LINE} />
            </div>
            <div className="flex flex-[2] flex-col justify-between">
              <div className={LINE} />
              <div className={LINE} />
              <div className={LINE} />
              <div className={LINE} />
            </div>
          </div>
        </div>
      );
    case "list":
      return (
        <div aria-hidden className={cn(frame, "flex-col justify-between")}>
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center gap-1">
              <div className="size-1.5 rounded-full bg-foreground/40" />
              <div className={cn(LINE, "flex-1")} />
              <div className={cn(BOX, "size-3")} />
            </div>
          ))}
        </div>
      );
    case "magazine":
      return (
        <div aria-hidden className={cn(frame, "grid grid-cols-3 grid-rows-2")}>
          <div className={cn(BOX, "col-span-2")} />
          <div className={BOX} />
          <div className={BOX} />
          <div className={BOX} />
          <div className={BOX} />
        </div>
      );
  }
}

function LayoutPicker({
  value,
  onChange,
}: {
  value: Layout;
  onChange(layout: Layout): void;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="pb-1.5 font-medium">Layout</legend>
      <div className="grid grid-cols-2 gap-2">
        {LAYOUTS.map((layout) => {
          const { label, hint } = LAYOUT_INFO[layout];
          return (
            <label
              key={layout}
              className="flex cursor-pointer flex-col gap-1.5 rounded-lg border border-border p-2 hover:bg-accent/50 has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring"
            >
              <input
                type="radio"
                name="layout"
                value={layout}
                checked={layout === value}
                className="sr-only"
                onChange={() => onChange(layout)}
              />
              <Sketch layout={layout} />
              <span className="font-medium">{label}</span>
              <span className="text-xs text-muted-foreground">{hint}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** The address as the server takes it, or `undefined` for what is not the address of a site. */
function addressOf(typed: string): string | undefined {
  const text = typed.trim();
  const url = URL.parse(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
  return url !== null &&
    /^https?:$/.test(url.protocol) &&
    url.hostname.includes(".")
    ? url.href
    : undefined;
}

/**
 * The form of a source, in a dialog: a new one, or `source` to give it another name and layout.
 * A source keeps its address, which its id and its articles hang on.
 */
export function SourceForm({
  source,
  onClose,
}: {
  source?: Followed;
  onClose(): void;
}) {
  const id = useId();
  const [url, setUrl] = useState(source?.url ?? "");
  const [name, setName] = useState(source?.name ?? "");
  const [layout, setLayout] = useState<Layout>(source?.layout ?? LAYOUTS[0]);
  const [invalid, setInvalid] = useState(false);
  const refused = useNews((page) => page.refused);
  const { AddSource, ChangeSource } = useNewsCommands();
  const sent = source === undefined ? AddSource : ChangeSource;
  const address = addressOf(url);
  const site = address === undefined ? undefined : siteOf(address);

  useEffect(() => {
    if (sent.status !== "succeeded") {
      return;
    }
    if (source === undefined && address !== undefined) {
      navigate({ page: "news", source: sourceId(address) });
    }
    onClose();
  }, [sent.status]);

  const error = invalid
    ? "Write the address of a site, such as theverge.com."
    : sent.status === "failed"
      ? refused
      : undefined;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const called = name.trim();
            if (source !== undefined) {
              ChangeSource({
                id: source.id,
                name: called === "" ? siteOf(source.url) : called,
                layout,
              });
            } else if (address === undefined) {
              setInvalid(true);
              event.currentTarget.querySelector("input")?.focus();
            } else {
              AddSource({
                url: address,
                ...(called === "" ? {} : { name: called }),
                layout,
              });
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {source === undefined ? "Add a source" : "Name and layout"}
            </DialogTitle>
            <DialogDescription>
              {source === undefined
                ? "A site whose news you want here. The News Reader reads it, and the News Editor publishes what it found."
                : siteOf(source.url)}
            </DialogDescription>
          </DialogHeader>
          {source === undefined && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-url`} className="font-medium">
                Address
              </label>
              <Input
                id={`${id}-url`}
                name="url"
                type="url"
                inputMode="url"
                value={url}
                placeholder="theverge.com"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                aria-required
                aria-invalid={error !== undefined}
                aria-describedby={error === undefined ? undefined : `${id}-error`}
                onChange={(event) => {
                  setUrl(event.target.value);
                  setInvalid(false);
                }}
              />
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-name`} className="font-medium">
              Name
            </label>
            <Input
              id={`${id}-name`}
              name="name"
              value={name}
              placeholder={site ?? "The site's name"}
              maxLength={60}
              autoComplete="off"
              autoFocus={source !== undefined}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <LayoutPicker value={layout} onChange={setLayout} />
          {error !== undefined && (
            <p id={`${id}-error`} role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={sent.isInFlight}>
              {source === undefined ? "Add source" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Asks before a source leaves the page. */
export function RemoveSource({
  source,
  onClose,
}: {
  source: Followed;
  onClose(): void;
}) {
  const { RemoveSource: Remove } = useNewsCommands();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {source.name}?</DialogTitle>
          <DialogDescription>
            Its articles leave the page.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="lg"
            onClick={() => {
              Remove({ id: source.id });
              onClose();
            }}
          >
            Remove
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
