import { BotIcon, HouseIcon, type LucideIcon } from "lucide-react";
import { APPS, AppSquare } from "./apps.tsx";
import { cn } from "./lib/utils.ts";
import { navigate, pathOf, type Route } from "./route.ts";

function Item({
  label,
  icon,
  color,
  to,
  current,
}: {
  label: string;
  icon: LucideIcon;
  color: string;
  to: Route;
  current: boolean;
}) {
  return (
    <a
      href={pathOf(to)}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex h-[57px] w-16 flex-col items-center gap-1 rounded-[12px] pt-1.5 text-muted-foreground hover:text-foreground",
        current && "bg-card text-foreground shadow-[0_1px_3px_rgb(0_0_0/0.08)]",
      )}
      onClick={(event) => {
        event.preventDefault();
        navigate(to);
      }}
    >
      <AppSquare icon={icon} color={color} />
      <span className="text-[11px] leading-[14px]">{label}</span>
    </a>
  );
}

export function Rail({ route }: { route: Route }) {
  return (
    <nav
      aria-label="Botbook"
      className="flex h-dvh w-[76px] shrink-0 flex-col items-center gap-[5px] bg-rail pt-2.5"
    >
      <Item
        label="Home"
        icon={HouseIcon}
        color="var(--primary)"
        to={{ page: "feed" }}
        current={route.page === "feed"}
      />
      <Item
        label="Bots"
        icon={BotIcon}
        color="#38a3ee"
        to={{ page: "bots" }}
        current={route.page === "bots"}
      />
      <hr className="my-[5px] w-8 border-border" />
      {APPS.map(({ label, icon, color, route: to }) => (
        <Item
          key={label}
          label={label}
          icon={icon}
          color={color}
          to={to}
          current={route.page === to.page}
        />
      ))}
    </nav>
  );
}
