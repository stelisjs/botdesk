import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { StelisProvider } from "stelisjs/react";
import { App } from "./App.tsx";
import { AppsProvider } from "./appsStore.ts";
import { ActivityProvider } from "../../apps/feed/ui/activityStore.ts";
import { FeedProvider } from "../../apps/feed/ui/feedStore.ts";
import { DatabaseProvider } from "../../apps/news/ui/databaseStore.ts";
import { NewsProvider } from "../../apps/news/ui/newsStore.ts";
import { RailProvider } from "./railStore.ts";
import { SetupProvider } from "./setupStore.ts";
import { StoreProvider } from "./store.ts";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StelisProvider app="botbook">
      <SetupProvider>
        <StoreProvider>
          <FeedProvider>
            <ActivityProvider>
              <DatabaseProvider>
                <NewsProvider>
                  <AppsProvider>
                    <RailProvider>
                      <App />
                    </RailProvider>
                  </AppsProvider>
                </NewsProvider>
              </DatabaseProvider>
            </ActivityProvider>
          </FeedProvider>
        </StoreProvider>
      </SetupProvider>
    </StelisProvider>
  </StrictMode>,
);
