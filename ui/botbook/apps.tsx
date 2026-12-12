import { DatabaseIcon, PuzzleIcon, type LucideIcon } from "lucide-react";
import type { ComponentType } from "react";
import { newsApp } from "../../apps/news/ui/app.tsx";
import { BotTables } from "./BotTables.tsx";
import { DatabaseIcon as DatabaseRailIcon, type RailIcon } from "./railIcons.tsx";
import type { Route } from "./route.ts";

/** An app with a page, as the rail shows it under Feed. */
export interface App {
  label: string;
  icon: LucideIcon;
  /** The app's icon on the rail, which fills in while its page is open. */
  railIcon: RailIcon;
  /** The colour of the square behind the app's icon. */
  color: string;
  route: Route;
  /** The plugin a bot turns on to use the app. */
  plugin: string;
  /** What a bot did in the app, under it on the bot's Apps tab. */
  Activity?: ComponentType<{ bot: string }>;
}

export const APPS: App[] = [
  {
    label: "Databases",
    icon: DatabaseIcon,
    railIcon: DatabaseRailIcon,
    color: "#8554fd",
    route: { page: "databases" },
    plugin: "database",
    Activity: BotTables,
  },
  newsApp,
];

export const appOf = (plugin: string) =>
  APPS.find((app) => app.plugin === plugin);

/** The square an app's icon sits in, as a bot's Apps tab draws it. A plugin with no app is grey. */
export function AppSquare({
  icon: Icon = PuzzleIcon,
  color = "#a3a3a3",
}: {
  icon?: LucideIcon;
  color?: string;
}) {
  return (
    <span
      aria-hidden
      className="flex size-8 shrink-0 items-center justify-center rounded-[9px] text-white"
      style={{ backgroundColor: color }}
    >
      <Icon className="size-[18px]" />
    </span>
  );
}
