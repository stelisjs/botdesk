import { Chat } from "stelisjs/react";
import { APPS } from "./apps.tsx";
import { AppsPage } from "./AppsPage.tsx";
import { desktop } from "./desktop.ts";
import { useChatPlacement } from "./messagesChat.ts";
import { Feed } from "../../apps/feed/ui/Feed.tsx";
import { News } from "../../apps/news/ui/News.tsx";
import { Rail } from "./Rail.tsx";
import { useRail } from "./railStore.ts";
import { useRoute, type Route } from "./route.ts";
import { Setup } from "./Setup.tsx";
import { useSetup } from "./setupStore.ts";
import "./botdesk.css";

/** The chat calls them plugins. Botdesk calls them apps, as its rail and its Apps page do. */
const CHAT_LABELS = {
  botPlugins: "Apps",
  plugins: "Apps",
  pluginSettings: "App settings",
  noPlugins: "No apps are installed.",
  noPluginSettings: "This app has no settings.",
};

/**
 * Every page but Messages, which is the chat itself. The page of an app that is off is the Apps
 * page, where the user turns it on.
 */
function Page({ route }: { route: Exclude<Route, { page: "messages" }> }) {
  const enabled = useRail((rail) => rail.enabled);
  const app = APPS.find((each) => each.route.page === route.page);
  if (app !== undefined) {
    if (enabled === undefined) {
      return null;
    }
    if (!enabled.includes(app.plugin)) {
      return <AppsPage />;
    }
  }
  switch (route.page) {
    case "feed":
      return <Feed />;
    case "news":
      return <News route={route} />;
    case "apps":
      return <AppsPage />;
  }
}

export function App() {
  const route = useRoute();
  const status = useSetup((setup) => setup.status);
  const named = useSetup((setup) => setup.name !== undefined);
  const folder = useSetup((setup) =>
    setup.status === "done" ? setup.folder : undefined,
  );
  const placement = useChatPlacement(route);
  if (status === "loading") {
    return null;
  }
  if (status !== "done" || !named) {
    return <Setup />;
  }
  const bridge = desktop();
  const chat = (
    <Chat
      navigation={false}
      labels={CHAT_LABELS}
      {...placement}
      pickFolder={bridge && (() => bridge.pickFolder(folder))}
    />
  );
  // The chat stays at one place in the tree on every page. Mounted anew it would forget the view it
  // was asked for, such as the form for a new bot, on the way from its dock to the Messages page.
  return (
    <div className="flex h-dvh">
      <Rail route={route} />
      <div className="h-full min-w-0 flex-1">
        {route.page === "messages" ? null : <Page route={route} />}
        {chat}
      </div>
    </div>
  );
}
