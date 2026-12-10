import { useState } from "react";
import { Chat, useChats } from "stelisjs/react";
import { Bots } from "./Bots.tsx";
import { Databases } from "./Databases.tsx";
import { takeToMessages } from "./chatDialog.ts";
import { desktop } from "./desktop.ts";
import { Feed } from "./Feed.tsx";
import { Messages } from "./Messages.tsx";
import { Profile } from "./Profile.tsx";
import { Rail } from "./Rail.tsx";
import { navigate, useRoute, type Route } from "./route.ts";
import { Setup } from "./Setup.tsx";
import { useSetup } from "./setupStore.ts";
import "./botbook.css";

function Page({ route }: { route: Route }) {
  switch (route.page) {
    case "feed":
      return <Feed />;
    case "messages":
      return <Messages open={route.channel} />;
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
  const folder = useSetup((setup) =>
    setup.status === "done" ? setup.folder : undefined,
  );
  const direct = useChats((chats) => chats.direct);
  /** The chat's dialog, for what the Messages page does not have: making a bot, a bot's settings. */
  const [dialog, setDialog] = useState(false);
  if (status === "loading") {
    return null;
  }
  if (status !== "done") {
    return <Setup />;
  }
  const bridge = desktop();
  return (
    <>
      <div className="flex h-dvh">
        <Rail route={route} />
        <div className="h-full min-w-0 flex-1">
          <Page route={route} />
        </div>
      </div>
      <Chat
        dynamicBots
        launcher={route.page === "messages" ? "none" : "dock"}
        open={dialog}
        onOpenChange={(open) => {
          const to = open ? takeToMessages(direct) : undefined;
          if (to === undefined) {
            setDialog(open);
          } else {
            navigate(to);
          }
        }}
        pickFolder={bridge && (() => bridge.pickFolder(folder))}
      />
    </>
  );
}
