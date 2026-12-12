import { useEffect } from "react";
import { appOf, AppSquare } from "./apps.tsx";
import { Switch } from "./components/ui/switch.tsx";
import type { Bot } from "./Profile.tsx";
import {
  useProfile,
  useProfileCommands,
  type Plugin,
} from "./profileStore.ts";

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
