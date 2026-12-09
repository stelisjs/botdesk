import { useMemo, useSyncExternalStore } from "react";

export type Route =
  | { page: "feed" }
  | { page: "catalogues"; catalogue?: string };

export function routeOf(path: string): Route {
  const [page, catalogue] = path
    .split("/")
    .filter(Boolean)
    .map(decodeURIComponent);
  if (page !== "catalogues") {
    return { page: "feed" };
  }
  return catalogue === undefined
    ? { page: "catalogues" }
    : { page: "catalogues", catalogue };
}

export function pathOf(route: Route): string {
  if (route.page === "feed") {
    return "/";
  }
  return route.catalogue === undefined
    ? "/catalogues"
    : `/catalogues/${encodeURIComponent(route.catalogue)}`;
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

export function useRoute(): Route {
  const path = useSyncExternalStore(subscribe, () => location.pathname);
  return useMemo(() => routeOf(path), [path]);
}
