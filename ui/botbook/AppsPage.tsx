import { useEffect } from "react";
import { appOf, AppSquare, type App } from "./apps.tsx";
import { Badge } from "./components/ui/badge.tsx";
import { Switch } from "./components/ui/switch.tsx";
import {
  useProfile,
  useProfileCommands,
  type Plugin,
} from "./profileStore.ts";
import { useRail, useRailCommands } from "./railStore.ts";
import { linkTo } from "./route.ts";

/** The switch that puts the app's page on the rail or takes it off. */
function InSidebar({ app: { label, plugin } }: { app: App }) {
  const hidden = useRail((rail) => rail.hidden);
  const { HideAppFromRail, ShowAppInRail } = useRailCommands();
  if (hidden === undefined) {
    return null;
  }
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
      <span>Show in sidebar</span>
      <Switch
        label={`Show ${label} in sidebar`}
        on={!hidden.includes(plugin)}
        onChange={(on) =>
          on ? ShowAppInRail({ app: plugin }) : HideAppFromRail({ app: plugin })
        }
      />
    </div>
  );
}

function AppCard({ plugin: { name, description } }: { plugin: Plugin }) {
  const app = appOf(name);
  return (
    <article aria-label={name} className="card flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <AppSquare icon={app?.icon} color={app?.color} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="text-[15px] leading-5 font-semibold">
            {app === undefined ? (
              name
            ) : (
              <a {...linkTo(app.route)} className="hover:underline">
                {app.label}
              </a>
            )}
          </h2>
          {description !== undefined && (
            <p className="text-muted-foreground">{description}</p>
          )}
        </div>
        <Badge variant="secondary">Enabled</Badge>
      </div>
      {app !== undefined && <InSidebar app={app} />}
    </article>
  );
}

/** Every app that is enabled, with what it is for and whether its page is on the rail. */
export function AppsPage() {
  const apps = useProfile((page) => page.apps);
  const refused = useProfile((page) => page.refused.apps);
  const railRefused = useRail((rail) => rail.refused);
  const { ListApps } = useProfileCommands();
  useEffect(() => {
    ListApps();
  }, []);
  return (
    <main className="h-full overflow-y-auto px-4">
      <div className="mx-auto flex w-full max-w-[576px] flex-col gap-4 pt-6 pb-24">
        <h1 className="text-base font-medium">Apps</h1>
        {apps?.length === 0 && (
          <p className="card text-center text-muted-foreground">
            No apps are installed.
          </p>
        )}
        {apps?.map((plugin) => (
          <AppCard key={plugin.name} plugin={plugin} />
        ))}
        {(refused ?? railRefused) !== undefined && (
          <p role="alert" className="text-destructive">
            {refused ?? railRefused}
          </p>
        )}
      </div>
    </main>
  );
}
