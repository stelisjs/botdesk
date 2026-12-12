import { useEffect } from "react";
import { appOf, AppSquare } from "./apps.tsx";
import { cn } from "./lib/utils.ts";
import type { Bot } from "./Profile.tsx";
import {
  useProfile,
  useProfileCommands,
  type Plugin,
} from "./profileStore.ts";

function Switch({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange(on: boolean): void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={cn(
        "relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors",
        on ? "bg-primary" : "bg-input",
      )}
      onClick={() => onChange(!on)}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm transition-transform",
          on && "translate-x-4",
        )}
      />
    </button>
  );
}

function AppCard({
  bot,
  plugin,
  on,
  onChange,
}: {
  bot: Bot;
  plugin: Plugin;
  on: boolean;
  onChange(on: boolean): void;
}) {
  const app = appOf(plugin.name);
  const Activity = app?.Activity;
  return (
    <article aria-label={plugin.name} className="card flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <AppSquare icon={app?.icon} color={app?.color} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="text-[15px] leading-5 font-semibold">{plugin.name}</h2>
          {plugin.description !== undefined && (
            <p className="text-muted-foreground">{plugin.description}</p>
          )}
        </div>
        <Switch
          label={`${bot.name} uses ${plugin.name}`}
          on={on}
          onChange={onChange}
        />
      </div>
      {Activity !== undefined && <Activity bot={bot.id} />}
    </article>
  );
}

/** The plugins with tools, each with a switch that gives the bot its tools. */
export function BotApps({ bot }: { bot: Bot }) {
  const apps = useProfile((page) => page.apps);
  const refused = useProfile((page) => page.refused.apps);
  const { ListApps, SwitchApp } = useProfileCommands();
  useEffect(() => {
    ListApps();
  }, []);
  const switchApp = (plugin: string, on: boolean) => {
    const { id, name, template, config, prompt, avatar, folder, version } =
      bot;
    SwitchApp({
      id,
      name,
      template,
      config,
      ...(prompt === undefined ? {} : { prompt }),
      ...(avatar === undefined ? {} : { avatar }),
      ...(folder === undefined ? {} : { folder }),
      plugins: on
        ? [...bot.plugins.filter((each) => each !== plugin), plugin]
        : bot.plugins.filter((each) => each !== plugin),
      version,
    });
  };
  return (
    <>
      {apps?.length === 0 && (
        <p className="card text-center text-muted-foreground">
          No app has tools a bot can use.
        </p>
      )}
      {apps?.map((plugin) => (
        <AppCard
          key={plugin.name}
          bot={bot}
          plugin={plugin}
          on={bot.plugins.includes(plugin.name)}
          onChange={(on) => switchApp(plugin.name, on)}
        />
      ))}
      {refused !== undefined && (
        <p role="alert" className="text-destructive">
          {refused}
        </p>
      )}
    </>
  );
}
