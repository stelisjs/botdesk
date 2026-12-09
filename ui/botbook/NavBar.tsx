import { cn } from "./lib/utils.ts";
import { navigate, pathOf, type Route } from "./route.ts";

const PAGES: { label: string; route: Route }[] = [
  { label: "Feed", route: { page: "feed" } },
  { label: "Catalogues", route: { page: "catalogues" } },
];

export function NavBar({ route }: { route: Route }) {
  return (
    <header className="shrink-0 border-b border-foreground/10">
      <nav aria-label="Botbook" className="flex items-center gap-1 px-4 py-2">
        <span className="mr-3 font-medium">Botbook</span>
        {PAGES.map(({ label, route: to }) => {
          const current = route.page === to.page;
          return (
            <a
              key={label}
              href={pathOf(to)}
              aria-current={current ? "page" : undefined}
              className={cn(
                "rounded-md px-2.5 py-1 text-muted-foreground hover:bg-card/60 hover:text-foreground",
                current && "bg-card text-foreground",
              )}
              onClick={(event) => {
                event.preventDefault();
                navigate(to);
              }}
            >
              {label}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
