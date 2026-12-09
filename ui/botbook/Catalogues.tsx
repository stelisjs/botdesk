import { CheckIcon } from "lucide-react";
import { botAvatar, Squishmoji, useChats } from "stelisjs/react";
import { MAX_ROWS } from "../../apps/catalogue/commands.ts";
import type { Catalogue, Field } from "../../apps/catalogue/schema.ts";
import {
  useCatalogueCommands,
  useCatalogues,
  type Entries,
} from "./catalogueStore.ts";
import { Button } from "./components/ui/button.tsx";
import { whenPosted } from "./Feed.tsx";
import { cn } from "./lib/utils.ts";
import { linkTo, navigate } from "./route.ts";
import { useCommands } from "./store.ts";
import { useThrottled } from "./useThrottled.ts";

function NoCatalogues() {
  const { OpenChat } = useCommands();
  return (
    <section className="mx-auto mt-[20vh] flex max-w-md flex-col items-center gap-3 px-6 text-center">
      <h1 className="text-base font-medium">No catalogues yet</h1>
      <p className="text-muted-foreground">
        A bot with <strong className="text-foreground">catalogue</strong> ticked
        in its form makes a catalogue when it needs to keep a list, such as{" "}
        <code>companies</code> for the companies behind the job ads it reads.
        Every bot with <strong className="text-foreground">catalogue</strong>{" "}
        ticked reads and fills the same catalogues.
      </p>
      <Button size="lg" onClick={() => OpenChat()}>
        Open the chat
      </Button>
    </section>
  );
}

function List({
  catalogues,
  open,
}: {
  catalogues: Catalogue[];
  open?: string;
}) {
  return (
    <nav
      aria-label="Catalogues"
      className="card sticky top-0 w-64 shrink-0 self-start p-2"
    >
      <ul className="flex flex-col gap-1">
        {catalogues.map(({ name, description }) => (
          <li key={name}>
            <a
              href={`/catalogues/${name}`}
              aria-current={name === open ? "page" : undefined}
              className={cn(
                "block rounded-[10px] px-2.5 py-2 hover:bg-background/60",
                name === open && "bg-background",
              )}
              onClick={(event) => {
                event.preventDefault();
                navigate({ page: "catalogues", catalogue: name });
              }}
            >
              <span className="block font-medium">{name}</span>
              <span className="line-clamp-2 text-muted-foreground">
                {description}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Cell({ field, value }: { field: Field; value: unknown }) {
  if (field.type === "boolean") {
    return value === 1 || value === true ? (
      <CheckIcon aria-label="yes" className="size-4" />
    ) : null;
  }
  if (value === null || value === undefined) {
    return null;
  }
  const text = String(value);
  return (
    <span className="block max-w-80 truncate" title={text}>
      {text}
    </span>
  );
}

function SavedBy({ bot }: { bot: unknown }) {
  const id = typeof bot === "string" ? bot : undefined;
  const instance = useChats((state) =>
    id === undefined ? undefined : state.instances[id],
  );
  if (id === undefined) {
    return null;
  }
  return (
    <a
      {...linkTo({ page: "bots", bot: id })}
      className="flex items-center gap-1.5 hover:underline"
    >
      <Squishmoji
        {...botAvatar(id, instance?.avatar)}
        size="1.25rem"
        className="shrink-0"
      />
      {instance?.name ?? id}
    </a>
  );
}

function EntriesTable({
  catalogue,
  entries,
}: {
  catalogue: Catalogue;
  entries: Entries;
}) {
  const { fields } = catalogue;
  const cell = "px-3 py-2 first:pl-4 last:pr-4";
  const heading = `${cell} text-left font-medium text-muted-foreground`;
  return (
    <div className="-mx-4 overflow-x-auto border-t border-border">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-border">
            {fields.map((field) => (
              <th
                key={field.name}
                scope="col"
                className={heading}
                title={field.description}
              >
                {field.name}
              </th>
            ))}
            <th scope="col" className={heading}>
              by
            </th>
            <th scope="col" className={heading}>
              saved
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.rows.map((row, index) => {
            const savedAt = row["saved_at"];
            return (
              <tr
                key={String(row[catalogue.key] ?? index)}
                className="border-b border-border/60 last:border-0"
              >
                {fields.map((field) => (
                  <td key={field.name} className={`${cell} align-top`}>
                    <Cell field={field} value={row[field.name]} />
                  </td>
                ))}
                <td className={`${cell} align-top whitespace-nowrap`}>
                  <SavedBy bot={row["saved_by"]} />
                </td>
                <td
                  className={`${cell} align-top whitespace-nowrap text-muted-foreground`}
                >
                  {typeof savedAt === "string" && (
                    <time
                      dateTime={savedAt}
                      title={new Date(savedAt).toLocaleString()}
                    >
                      {whenPosted(savedAt)}
                    </time>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const entriesOf = (count: number) =>
  `${count} ${count === 1 ? "entry" : "entries"}`;

function OpenCatalogue({ catalogue }: { catalogue: Catalogue }) {
  const { name, description, key } = catalogue;
  const entries = useCatalogues((page) => page.entries[name]);
  const refused = useCatalogues((page) => page.refused);
  const version = useCatalogues((page) => page.changes[name] ?? 0);
  const { LoadEntries } = useCatalogueCommands();
  useThrottled(() => LoadEntries({ catalogue: name }), version);
  return (
    <section className="flex flex-col gap-3">
      <header className="flex flex-col gap-1">
        <h1 className="text-base font-medium">{name}</h1>
        <p>{description}</p>
        <p className="text-muted-foreground">
          Key: <code>{key}</code>
          {entries !== undefined && <> · {entriesOf(entries.count)}</>}
        </p>
      </header>
      {refused !== undefined && (
        <p role="alert" className="text-destructive">
          {refused}
        </p>
      )}
      {entries !== undefined &&
        (entries.rows.length === 0 ? (
          <p className="text-muted-foreground">
            No entries yet. They show here as bots save them.
          </p>
        ) : (
          <>
            <EntriesTable catalogue={catalogue} entries={entries} />
            {entries.truncated && (
              <p className="text-muted-foreground">
                Showing the newest {MAX_ROWS} of {entriesOf(entries.count)}.
              </p>
            )}
          </>
        ))}
    </section>
  );
}

export function Catalogues({ open }: { open?: string }) {
  const catalogues = useCatalogues((page) => page.catalogues);
  if (catalogues === undefined) {
    return null;
  }
  const listed = Object.values(catalogues).sort((one, other) =>
    one.name.localeCompare(other.name),
  );
  if (listed.length === 0) {
    return (
      <main className="h-full overflow-y-auto">
        <NoCatalogues />
      </main>
    );
  }
  const catalogue = open === undefined ? undefined : catalogues[open];
  return (
    <div className="h-full overflow-y-auto px-6 pt-6 pb-24">
      <div className="flex items-start gap-4">
        <List catalogues={listed} open={open} />
        <main className="card min-w-0 flex-1">
          {catalogue !== undefined ? (
            <OpenCatalogue key={catalogue.name} catalogue={catalogue} />
          ) : (
            <p className="py-16 text-center text-muted-foreground">
              {open === undefined
                ? "Choose a catalogue to see its entries."
                : `There is no catalogue named ${open}.`}
            </p>
          )}
        </main>
      </div>
    </div>
  );
}
