import { FileIcon, FolderIcon, RefreshCwIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useChats } from "stelisjs/react";
import { folderOf, type BotFile } from "../../bots/folders.ts";
import { Button } from "./components/ui/button.tsx";
import { desktop } from "./desktop.ts";
import { whenPosted } from "./Feed.tsx";
import type { Bot } from "./Profile.tsx";
import {
  listingKey,
  useProfile,
  useProfileCommands,
} from "./profileStore.ts";

const UNITS = ["KB", "MB", "GB", "TB"];

export function sizeOf(bytes: number): string {
  if (bytes < 1000) {
    return `${bytes} B`;
  }
  let size = bytes;
  let unit = -1;
  while (size >= 1000 && unit < UNITS.length - 1) {
    size /= 1000;
    unit += 1;
  }
  return `${size < 10 ? size.toFixed(1) : Math.round(size)} ${UNITS[unit]}`;
}

const joined = (...parts: string[]) =>
  parts.filter((part) => part !== "").join("/");

const parentOf = (path: string) => path.split("/").slice(0, -1).join("/");

function Refused() {
  const refused = useProfile((page) => page.refused.files);
  return (
    refused !== undefined && (
      <p role="alert" className="text-destructive">
        {refused}
      </p>
    )
  );
}

function NoFolder({ bot }: { bot: Bot }) {
  const { MakeFolder } = useProfileCommands();
  return (
    <section className="card flex flex-col items-start gap-3">
      <p className="text-muted-foreground">
        {bot.name} has no folder of its own. Botbook can make one in the folder
        you chose at setup, and {bot.name}'s direct message will work there.
      </p>
      <Button
        size="lg"
        onClick={() => MakeFolder({ bot: bot.id, name: bot.name })}
      >
        Make folder
      </Button>
      <Refused />
    </section>
  );
}

function Entry({
  entry,
  path,
  onOpen,
}: {
  entry: BotFile;
  path: string;
  onOpen(): void;
}) {
  const bridge = desktop();
  const { name, folder, size, modified } = entry;
  const Icon = folder ? FolderIcon : FileIcon;
  const label = (
    <>
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <span className="truncate">{name}</span>
    </>
  );
  const named = "flex min-w-0 items-center gap-2 text-left";
  return (
    <li className="flex items-center justify-between gap-3 py-2">
      {folder ? (
        <button
          type="button"
          className={`${named} cursor-pointer font-medium hover:underline`}
          onClick={onOpen}
        >
          {label}
        </button>
      ) : bridge === undefined ? (
        <span className={named}>{label}</span>
      ) : (
        <button
          type="button"
          title="Show in Finder"
          className={`${named} cursor-pointer hover:underline`}
          onClick={() => void bridge.showInFolder(path)}
        >
          {label}
        </button>
      )}
      <span className="flex shrink-0 gap-3 text-muted-foreground">
        {!folder && <span>{sizeOf(size)}</span>}
        <time dateTime={modified} title={new Date(modified).toLocaleString()}>
          {whenPosted(modified)}
        </time>
      </span>
    </li>
  );
}

function Folder({ bot, folder }: { bot: Bot; folder: string }) {
  const [path, setPath] = useState("");
  const listing = useProfile(
    (page) => page.files[listingKey({ bot: bot.id, path })],
  );
  const { LoadFiles } = useProfileCommands();
  const load = () => LoadFiles({ bot: bot.id, path });
  useEffect(() => {
    load();
  }, [bot.id, folder, path]);
  const shown = listing?.folder === folder ? listing : undefined;
  return (
    <section aria-label="Files" className="card flex flex-col gap-2">
      <header className="flex items-center justify-between gap-3">
        <code className="min-w-0 truncate" title={joined(folder, path)}>
          {joined(folder, path)}
        </code>
        <Button variant="outline" size="lg" onClick={load}>
          <RefreshCwIcon />
          Refresh
        </Button>
      </header>
      <Refused />
      {shown !== undefined && (
        <ul className="-mx-4 flex flex-col divide-y divide-border border-t border-border px-4">
          {path !== "" && (
            <li className="py-2">
              <button
                type="button"
                className="flex cursor-pointer items-center gap-2 font-medium hover:underline"
                onClick={() => setPath(parentOf(path))}
              >
                <FolderIcon className="size-4 text-muted-foreground" />
                ..
              </button>
            </li>
          )}
          {shown.entries.map((entry) => (
            <Entry
              key={entry.name}
              entry={entry}
              path={joined(folder, path, entry.name)}
              onOpen={() => setPath(joined(path, entry.name))}
            />
          ))}
          {shown.entries.length === 0 && (
            <li className="py-6 text-center text-muted-foreground">
              {path === ""
                ? `The files ${bot.name} writes show up here.`
                : "This folder is empty."}
            </li>
          )}
        </ul>
      )}
    </section>
  );
}

/** The files in the bot's folder; a click on a file shows it in Finder. */
export function BotFiles({ bot }: { bot: Bot }) {
  const folder = useChats((chats) => folderOf(chats, bot.id));
  return folder === undefined ? (
    <NoFolder bot={bot} />
  ) : (
    <Folder key={folder} bot={bot} folder={folder} />
  );
}
