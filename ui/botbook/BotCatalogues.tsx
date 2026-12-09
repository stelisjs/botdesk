import { useChats } from "stelisjs/react";
import {
  catalogueVersion,
  useCatalogueCommands,
  useCatalogues,
} from "./catalogueStore.ts";
import { linkTo } from "./route.ts";
import { useThrottled } from "./useThrottled.ts";

/** The catalogues the bot made or saved entries in, under the catalogue app on its Apps tab. */
export function BotCatalogues({ bot }: { bot: string }) {
  const name = useChats((chats) => chats.instances[bot]?.name ?? bot);
  const catalogues = useCatalogues((page) => page.byBot?.[bot]);
  const version = useCatalogues(catalogueVersion);
  const { LoadBotCatalogues } = useCatalogueCommands();
  useThrottled(() => LoadBotCatalogues({ bot }), version);
  if (catalogues === undefined || catalogues.length === 0) {
    return null;
  }
  return (
    <ul
      aria-label={`${name}'s catalogues`}
      className="flex flex-col border-t border-border pt-2"
    >
      {catalogues.map(({ name: catalogue, made, saved }) => (
        <li
          key={catalogue}
          className="flex items-baseline justify-between gap-3 py-1"
        >
          <a
            {...linkTo({ page: "catalogues", catalogue })}
            className="font-medium hover:underline"
          >
            {catalogue}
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
