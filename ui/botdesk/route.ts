import { useMemo, useSyncExternalStore } from "react";

export type Route =
  | { page: "messages"; channel?: string }
  | { page: "feed" }
  | { page: "news"; source?: string }
  | { page: "news"; view: "database"; table?: string }
  | { page: "apps" };

/** The page of a path. Messages is the page every Botdesk has, so it is where any other path leads. */
export function routeOf(path: string): Route {
  const [page, name, tab, ...rest] = path
    .split("/")
    .filter(Boolean)
    .map(decodeURIComponent);
  if (page === "messages" && name !== undefined && tab === undefined) {
    return { page: "messages", channel: name };
  }
  if (page === "feed" && name === undefined) {
    return { page: "feed" };
  }
  if (page === "news" && name === undefined) {
    return { page: "news" };
  }
  if (page === "news" && name === "sources" && tab !== undefined && rest.length === 0) {
    return { page: "news", source: tab };
  }
  if (page === "news" && name === "database" && rest.length === 0) {
    return tab === undefined
      ? { page: "news", view: "database" }
      : { page: "news", view: "database", table: tab };
  }
  if (page === "apps" && name === undefined) {
    return { page: "apps" };
  }
  return { page: "messages" };
}

export function pathOf(route: Route): string {
  switch (route.page) {
    case "messages":
      return route.channel === undefined
        ? "/messages"
        : `/messages/${encodeURIComponent(route.channel)}`;
    case "feed":
      return "/feed";
    case "news":
      if (!("view" in route)) {
        return route.source === undefined
          ? "/news"
          : `/news/sources/${encodeURIComponent(route.source)}`;
      }
      return route.table === undefined
        ? "/news/database"
        : `/news/database/${encodeURIComponent(route.table)}`;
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
