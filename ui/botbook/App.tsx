import { Chat } from "stelisjs/react";
import { Feed } from "./Feed.tsx";
import { Setup } from "./Setup.tsx";
import { useSetup } from "./setupStore.ts";
import "./botbook.css";

export function App() {
  const status = useSetup((setup) => setup.status);
  if (status === "loading") {
    return null;
  }
  if (status !== "done") {
    return <Setup />;
  }
  return (
    <>
      <Feed />
      <Chat dynamicBots launcher="dock" />
    </>
  );
}
