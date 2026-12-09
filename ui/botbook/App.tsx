import { Chat } from "stelisjs/react";
import { Catalogues } from "./Catalogues.tsx";
import { desktop } from "./desktop.ts";
import { Feed } from "./Feed.tsx";
import { NavBar } from "./NavBar.tsx";
import { useRoute } from "./route.ts";
import { Setup } from "./Setup.tsx";
import { useSetup } from "./setupStore.ts";
import "./botbook.css";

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
      <div className="flex h-dvh flex-col">
        <NavBar route={route} />
        <div className="min-h-0 flex-1">
          {route.page === "feed" ? (
            <Feed />
          ) : (
            <Catalogues open={route.catalogue} />
          )}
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
