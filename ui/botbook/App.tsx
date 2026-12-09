import { Chat } from "stelisjs/react";
import { Bots } from "./Bots.tsx";
import { Catalogues } from "./Catalogues.tsx";
import { desktop } from "./desktop.ts";
import { Feed } from "./Feed.tsx";
import { Profile } from "./Profile.tsx";
import { Rail } from "./Rail.tsx";
import { useRoute, type Route } from "./route.ts";
import { Setup } from "./Setup.tsx";
import { useSetup } from "./setupStore.ts";
import "./botbook.css";

function Page({ route }: { route: Route }) {
  switch (route.page) {
    case "feed":
      return <Feed />;
    case "bots":
      return route.bot === undefined ? (
        <Bots />
      ) : (
        <Profile key={route.bot} bot={route.bot} tab={route.tab ?? "posts"} />
      );
    case "catalogues":
      return <Catalogues open={route.catalogue} />;
  }
}

export function App() {
  const route = useRoute();
  const status = useSetup((setup) => setup.status);
  const folder = useSetup((setup) =>
    setup.status === "done" ? setup.folder : undefined,
  );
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
        launcher="dock"
        pickFolder={bridge && (() => bridge.pickFolder(folder))}
      />
    </>
  );
}
