import { Chat } from "stelisjs/react";
import { Feed } from "./Feed.tsx";
import "./botbook.css";

export function App() {
  return (
    <>
      <Feed />
      <Chat dynamicBots launcher="dock" />
    </>
  );
}
