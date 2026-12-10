import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { StelisProvider } from "stelisjs/react";
import { ActivityProvider } from "./activityStore.ts";
import { App } from "./App.tsx";
import { DatabaseProvider } from "./databaseStore.ts";
import { ProfileProvider } from "./profileStore.ts";
import { SetupProvider } from "./setupStore.ts";
import { StoreProvider } from "./store.ts";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StelisProvider app="botbook">
      <SetupProvider>
        <StoreProvider>
          <DatabaseProvider>
            <ProfileProvider>
              <ActivityProvider>
                <App />
              </ActivityProvider>
            </ProfileProvider>
          </DatabaseProvider>
        </StoreProvider>
      </SetupProvider>
    </StelisProvider>
  </StrictMode>,
);
