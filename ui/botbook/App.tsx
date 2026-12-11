import { Chat } from "stelisjs/react";
import { Bots } from "./Bots.tsx";
import { Databases } from "./Databases.tsx";
import { desktop } from "./desktop.ts";
import { Feed } from "./Feed.tsx";
import { useChatPlacement } from "./messagesChat.ts";
import { Profile } from "./Profile.tsx";
import { Rail } from "./Rail.tsx";
import { useRoute, type Route } from "./route.ts";
import { Setup } from "./Setup.tsx";
import { useSetup } from "./setupStore.ts";
import "./botbook.css";

/** Every page but Messages, which is the chat itself. */
function Page({ route }: { route: Exclude<Route, { page: "messages" }> }) {
  switch (route.page) {
    case "feed":
      return <Feed />;
    case "bots":
      return route.bot === undefined ? (
        <Bots />
      ) : (
        <Profile key={route.bot} bot={route.bot} tab={route.tab ?? "posts"} />
      );
    case "databases":
      return <Databases open={route.table} />;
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
      dynamicBots
      navigation={false}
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
