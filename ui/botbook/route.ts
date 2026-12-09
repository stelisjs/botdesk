import { useMemo, useSyncExternalStore } from "react";

export const BOT_TABS = ["posts", "apps", "files"] as const;
export type BotTab = (typeof BOT_TABS)[number];

export type Route =
  | { page: "feed" }
  | { page: "bots"; bot?: string; tab?: BotTab }
  | { page: "catalogues"; catalogue?: string };

const isTab = (tab: string | undefined): tab is BotTab =>
  BOT_TABS.includes(tab as BotTab);

export function routeOf(path: string): Route {
  const [page, name, tab, ...rest] = path
    .split("/")
    .filter(Boolean)
    .map(decodeURIComponent);
  if (page === "bots") {
    if (name === undefined) {
      return { page: "bots" };
    }
    if (rest.length > 0 || (tab !== undefined && !isTab(tab))) {
      return { page: "feed" };
    }
    return { page: "bots", bot: name, tab: tab ?? "posts" };
  }
  if (page !== "catalogues") {
    return { page: "feed" };
  }
  return name === undefined
    ? { page: "catalogues" }
    : { page: "catalogues", catalogue: name };
}

export function pathOf(route: Route): string {
  switch (route.page) {
    case "feed":
      return "/";
    case "bots": {
      if (route.bot === undefined) {
        return "/bots";
      }
      const profile = `/bots/${encodeURIComponent(route.bot)}`;
      return route.tab === undefined || route.tab === "posts"
        ? profile
        : `${profile}/${route.tab}`;
    }
    case "catalogues":
      return route.catalogue === undefined
        ? "/catalogues"
        : `/catalogues/${encodeURIComponent(route.catalogue)}`;
  }
}

const listeners = new Set<() => void>();

export function navigate(route: Route) {
  const path = pathOf(route);
  if (path !== location.pathname) {
    history.pushState(null, "", path);
    for (const listener of listeners) {
      listener();
    }
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    removeEventListener("popstate", listener);
  };
}

/** A link to `to` that changes the page in place, as a click on it in the rail does. */
export const linkTo = (to: Route) => ({
  href: pathOf(to),
  onClick: (event: { preventDefault(): void }) => {
    event.preventDefault();
    navigate(to);
  },
});

export function useRoute(): Route {
  const path = useSyncExternalStore(subscribe, () => location.pathname);
  return useMemo(() => routeOf(path), [path]);
}
