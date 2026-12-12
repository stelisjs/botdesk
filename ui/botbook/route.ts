import { useMemo, useSyncExternalStore } from "react";

export const BOT_TABS = ["posts", "apps", "files"] as const;
export type BotTab = (typeof BOT_TABS)[number];

export type Route =
  | { page: "feed" }
  | { page: "messages"; channel?: string }
  | { page: "bots"; bot?: string; tab?: BotTab }
  | { page: "databases"; table?: string }
  | { page: "news" }
  | { page: "apps" };

const isTab = (tab: string | undefined): tab is BotTab =>
  BOT_TABS.includes(tab as BotTab);

export function routeOf(path: string): Route {
  const [page, name, tab, ...rest] = path
    .split("/")
    .filter(Boolean)
    .map(decodeURIComponent);
  if (page === "messages") {
    if (tab !== undefined) {
      return { page: "feed" };
    }
    return name === undefined
      ? { page: "messages" }
      : { page: "messages", channel: name };
  }
  if (page === "bots") {
    if (name === undefined) {
      return { page: "bots" };
    }
    if (rest.length > 0 || (tab !== undefined && !isTab(tab))) {
      return { page: "feed" };
    }
    return { page: "bots", bot: name, tab: tab ?? "posts" };
  }
  if (page === "news" && name === undefined) {
    return { page: "news" };
  }
  if (page === "apps" && name === undefined) {
    return { page: "apps" };
  }
  if (page !== "databases") {
    return { page: "feed" };
  }
  return name === undefined
    ? { page: "databases" }
    : { page: "databases", table: name };
}

export function pathOf(route: Route): string {
  switch (route.page) {
    case "feed":
      return "/";
    case "messages":
      return route.channel === undefined
        ? "/messages"
        : `/messages/${encodeURIComponent(route.channel)}`;
    case "bots": {
      if (route.bot === undefined) {
        return "/bots";
      }
      const profile = `/bots/${encodeURIComponent(route.bot)}`;
      return route.tab === undefined || route.tab === "posts"
        ? profile
        : `${profile}/${route.tab}`;
    }
    case "databases":
      return route.table === undefined
        ? "/databases"
        : `/databases/${encodeURIComponent(route.table)}`;
    case "news":
      return "/news";
    case "apps":
      return "/apps";
  }
}

const listeners = new Set<() => void>();

/** Goes to `route`; with `replace`, in place of the current entry in the history. */
export function navigate(route: Route, { replace = false } = {}) {
  const path = pathOf(route);
  if (path !== location.pathname) {
    if (replace) {
      history.replaceState(null, "", path);
    } else {
      history.pushState(null, "", path);
    }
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
