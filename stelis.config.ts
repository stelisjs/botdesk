import { resolve } from "node:path";
import {
  channelHandlers,
  channelSnapshots,
  executeCliCommandHandler,
  local,
  readSessionTitleHandler,
  reopenRunHandler,
  runAgentSessionHandler,
  type GetState,
  type StelisConfig,
} from "stelisjs";
import { activity } from "./apps/feed/activity.ts";
import { feedPlugin } from "./apps/feed/plugin.ts";
import { feed } from "./apps/feed/projection.ts";
import { tables } from "./apps/news/database/projection.ts";
import { news } from "./apps/news/plugin.ts";
import { newsPage } from "./apps/news/projection.ts";
import { claude } from "./bots/bots.ts";
import { readLibrary, serverOptions, skillOptions } from "./bots/library.ts";
import * as commands from "./commands/commands.ts";
import * as events from "./events/events.ts";
import applyBotChoices from "./handlers/applyBotChoices.ts";
import nameUser from "./handlers/nameUser.ts";
import {
  disableApp,
  enableApp,
  hideAppFromRail,
  showAppInRail,
} from "./handlers/railApps.ts";
import setUpClaude from "./handlers/setUpClaude.ts";
import { applyBotChoices as applyBotChoicesManager } from "./process-managers/applyBotChoices.ts";
import { rail } from "./projections/rail.ts";
import { setup } from "./projections/setup.ts";

/** The setup folder's library; empty before Botdesk is set up. */
const libraryOf = async (getState: GetState) => {
  const done = await getState(setup);
  return done.status === "done"
    ? readLibrary(done.folder)
    : { servers: {}, skills: {} };
};

export default {
  api: local({
    db: process.env.BOTDESK_DB,
    port: Number(process.env.BOTDESK_PORT ?? 4470),
  }),
  events,
  commands,
  plugins: [feedPlugin, news],
  handlers: [
    executeCliCommandHandler,
    reopenRunHandler,
    runAgentSessionHandler,
    readSessionTitleHandler,
    ...channelHandlers,
    nameUser,
    setUpClaude,
    applyBotChoices,
    enableApp,
    disableApp,
    hideAppFromRail,
    showAppInRail,
  ],
  processManagers: { applyBotChoices: applyBotChoicesManager },
  cacheProjections: [setup, rail],
  agents: {
    claude: {
      allowedTools: [
        "WebSearch",
        "WebFetch",
        "Read(./**)",
        `Read(/${resolve(import.meta.dirname, ".stelis/uploads")}/**)`,
        "Write(./**)",
        "Edit(./**)",
        "Glob(./**)",
        "Grep(./**)",
      ],
    },
  },
  botTemplates: [claude],
  fieldOptions: {
    servers: async ({ getState }) => serverOptions(await libraryOf(getState)),
    skills: async ({ getState }) => skillOptions(await libraryOf(getState)),
  },
  ui: [
    {
      port: Number(process.env.BOTDESK_UI_PORT ?? 4472),
      entrypoint: "./ui/botdesk",
      snapshots: {
        feed,
        setup,
        activity,
        rail,
        tables,
        news: newsPage,
        ...channelSnapshots,
      },
    },
  ],
} satisfies StelisConfig;
