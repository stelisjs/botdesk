import { useChats } from "stelisjs/react";
import {
  tablesVersion,
  useDatabaseCommands,
  useDatabase,
} from "./databaseStore.ts";
import { linkTo } from "./route.ts";
import { useThrottled } from "./useThrottled.ts";

/** The tables the bot made or saved entries in, under the table app on its Apps tab. */
export function BotTables({ bot }: { bot: string }) {
  const name = useChats((chats) => chats.instances[bot]?.name ?? bot);
  const tables = useDatabase((page) => page.byBot?.[bot]);
  const version = useDatabase(tablesVersion);
  const { LoadBotTables } = useDatabaseCommands();
  useThrottled(() => LoadBotTables({ bot }), version);
  if (tables === undefined || tables.length === 0) {
    return null;
  }
  return (
    <ul
      aria-label={`${name}'s tables`}
      className="flex flex-col border-t border-border pt-2"
    >
      {tables.map(({ name: table, made, saved }) => (
        <li
          key={table}
          className="flex items-baseline justify-between gap-3 py-1"
        >
          <a
            {...linkTo({ page: "databases", table })}
            className="font-medium hover:underline"
          >
            {table}
          </a>
          <span className="text-muted-foreground">
            {[made && `made by ${name}`, (saved > 0 || !made) && `${saved} saved`]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </li>
      ))}
    </ul>
  );
}
