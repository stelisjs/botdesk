import { APPS } from "./apps.tsx";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./components/ui/tooltip.tsx";
import { cn } from "./lib/utils.ts";
import {
  AppsIcon,
  HomeIcon,
  SendIcon,
  type RailIcon,
} from "./railIcons.tsx";
import { useRail } from "./railStore.ts";
import { navigate, pathOf, type Route } from "./route.ts";

function Item({
  label,
  icon: Icon,
  to,
  current,
}: {
  label: string;
  icon: RailIcon;
  to: Route;
  current: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <a
            href={pathOf(to)}
            aria-current={current ? "page" : undefined}
            className="group flex size-12 items-center justify-center rounded-[10px] text-foreground transition-colors hover:bg-accent"
            onClick={(event) => {
              event.preventDefault();
              navigate(to);
            }}
          />
        }
      >
        <Icon
          filled={current}
          className={cn(
            "size-6 transition-transform",
            !current && "group-hover:scale-105",
          )}
        />
        <span className="sr-only">{label}</span>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

export function Rail({ route }: { route: Route }) {
  const hidden = useRail((rail) => rail.hidden);
  // No app shows before the page knows which are hidden, so none shows and then goes.
  const apps =
    hidden === undefined
      ? []
      : APPS.filter(({ plugin }) => !hidden.includes(plugin));
  return (
    <TooltipProvider>
      <nav
        aria-label="Botbook"
        className="flex h-dvh w-[72px] shrink-0 flex-col items-center gap-2 py-4"
      >
        <Item
          label="Feed"
          icon={HomeIcon}
          to={{ page: "feed" }}
          current={route.page === "feed"}
        />
        <Item
          label="Messages"
          icon={SendIcon}
          to={{ page: "messages" }}
          current={route.page === "messages"}
        />
        {apps.length > 0 && (
          <hr className="my-1 w-6 border-t border-border" />
        )}
        {apps.map(({ label, railIcon, route: to }) => (
          <Item
            key={label}
            label={label}
            icon={railIcon}
            to={to}
            current={route.page === to.page}
          />
        ))}
        <div className="mt-auto">
          <Item
            label="Apps"
            icon={AppsIcon}
            to={{ page: "apps" }}
            current={route.page === "apps"}
          />
        </div>
      </nav>
    </TooltipProvider>
  );
}
