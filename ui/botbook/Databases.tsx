import { CheckIcon } from "lucide-react";
import { botAvatar, Squishmoji, useChats } from "stelisjs/react";
import { MAX_ROWS } from "../../apps/database/commands.ts";
import type { Table, Field } from "../../apps/database/schema.ts";
import {
  useDatabaseCommands,
  useDatabase,
  type Entries,
} from "./databaseStore.ts";
import { Button } from "./components/ui/button.tsx";
import { whenPosted } from "./when.ts";
import { cn } from "./lib/utils.ts";
import { linkTo, navigate } from "./route.ts";
import { useCommands } from "./store.ts";
import { useThrottled } from "./useThrottled.ts";

function NoTables() {
  const { OpenChat } = useCommands();
  return (
    <section className="mx-auto mt-[20vh] flex max-w-md flex-col items-center gap-3 px-6 text-center">
      <h1 className="text-base font-medium">No tables yet</h1>
      <p className="text-muted-foreground">
        A bot with <strong className="text-foreground">database</strong> ticked
        in its form makes a table when it needs to keep a list. Every bot with <strong className="text-foreground">database</strong>{" "}
        ticked reads and fills the same tables.
      </p>
      <Button size="lg" onClick={() => OpenChat()}>
        Open the chat
      </Button>
    </section>
  );
}

function List({
  tables,
  open,
}: {
  tables: Table[];
  open?: string;
}) {
  return (
    <nav
      aria-label="Tables"
      className="card sticky top-0 w-64 shrink-0 self-start p-2"
    >
      <ul className="flex flex-col gap-1">
        {tables.map(({ name, description }) => (
          <li key={name}>
            <a
              href={`/databases/${name}`}
              aria-current={name === open ? "page" : undefined}
              className={cn(
                "block rounded-[10px] px-2.5 py-2 hover:bg-accent",
                name === open && "bg-selected hover:bg-selected",
              )}
              onClick={(event) => {
                event.preventDefault();
                navigate({ page: "databases", table: name });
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
  table,
  entries,
}: {
  table: Table;
  entries: Entries;
}) {
  const { fields } = table;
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
                key={String(row[table.key] ?? index)}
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

function OpenTable({ table }: { table: Table }) {
  const { name, description, key } = table;
  const entries = useDatabase((page) => page.entries[name]);
  const refused = useDatabase((page) => page.refused);
  const version = useDatabase((page) => page.changes[name] ?? 0);
  const { LoadEntries } = useDatabaseCommands();
  useThrottled(() => LoadEntries({ table: name }), version);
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
            <EntriesTable table={table} entries={entries} />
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

export function Databases({ open }: { open?: string }) {
  const tables = useDatabase((page) => page.tables);
  if (tables === undefined) {
    return null;
  }
  const listed = Object.values(tables).sort((one, other) =>
    one.name.localeCompare(other.name),
  );
  if (listed.length === 0) {
    return (
      <main className="h-full overflow-y-auto">
        <NoTables />
      </main>
    );
  }
  const table = open === undefined ? undefined : tables[open];
  return (
    <div className="h-full overflow-y-auto px-6 pt-6 pb-24">
      <div className="flex items-start gap-4">
        <List tables={listed} open={open} />
        <main className="card min-w-0 flex-1">
          {table !== undefined ? (
            <OpenTable key={table.name} table={table} />
          ) : (
            <p className="py-16 text-center text-muted-foreground">
              {open === undefined
                ? "Choose a table to see its entries."
                : `There is no table named ${open}.`}
            </p>
          )}
        </main>
      </div>
    </div>
  );
}
