import { Chat } from "stelisjs/react";
import { desktop } from "./desktop.ts";
import { Feed } from "./Feed.tsx";
import { Setup } from "./Setup.tsx";
import { useSetup } from "./setupStore.ts";
import "./botbook.css";

export function App() {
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
      <Feed />
      <Chat
        dynamicBots
        launcher="dock"
        pickFolder={bridge && (() => bridge.pickFolder(folder))}
      />
    </>
  );
}
