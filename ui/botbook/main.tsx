import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { StelisProvider } from "stelisjs/react";
import { App } from "./App.tsx";
import { ChatsProvider } from "./chats.ts";
import { StoreProvider } from "./store.ts";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StelisProvider app="botbook">
      <ChatsProvider>
        <StoreProvider>
          <App />
        </StoreProvider>
      </ChatsProvider>
    </StelisProvider>
  </StrictMode>,
);
