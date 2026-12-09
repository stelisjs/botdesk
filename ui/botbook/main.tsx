import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { StelisProvider } from "stelisjs/react";
import { App } from "./App.tsx";
import { CatalogueProvider } from "./catalogueStore.ts";
import { ProfileProvider } from "./profileStore.ts";
import { SetupProvider } from "./setupStore.ts";
import { StoreProvider } from "./store.ts";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StelisProvider app="botbook">
      <SetupProvider>
        <StoreProvider>
          <CatalogueProvider>
            <ProfileProvider>
              <App />
            </ProfileProvider>
          </CatalogueProvider>
        </StoreProvider>
      </SetupProvider>
    </StelisProvider>
  </StrictMode>,
);
