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
import { table } from "./apps/database/plugin.ts";
import { tables } from "./apps/database/projection.ts";
import { news } from "./apps/news/plugin.ts";
import { frontPage } from "./apps/news/projection.ts";
import { claude } from "./bots/bots.ts";
import { readLibrary, serverOptions, skillOptions } from "./bots/library.ts";
import * as commands from "./commands/commands.ts";
import * as events from "./events/events.ts";
import applyBotChoices from "./handlers/applyBotChoices.ts";
import listBotFiles from "./handlers/listBotFiles.ts";
import makeBotFolder from "./handlers/makeBotFolder.ts";
import nameUser from "./handlers/nameUser.ts";
import postToFeed from "./handlers/postToFeed.ts";
import { hideAppFromRail, showAppInRail } from "./handlers/railApps.ts";
import setUpClaude from "./handlers/setUpClaude.ts";
import { applyBotChoices as applyBotChoicesManager } from "./process-managers/applyBotChoices.ts";
import { activity } from "./projections/activity.ts";
import { feed } from "./projections/feed.ts";
import { rail } from "./projections/rail.ts";
import { setup } from "./projections/setup.ts";

/** The setup folder's library; empty before Botbook is set up. */
const libraryOf = async (getState: GetState) => {
  const done = await getState(setup);
  return done.status === "done"
    ? readLibrary(done.folder)
    : { servers: {}, skills: {} };
};

export default {
  api: local({
    db: process.env.BOTBOOK_DB,
    port: Number(process.env.BOTBOOK_PORT ?? 4470),
  }),
  events,
  commands,
  plugins: [table, news],
  handlers: [
    executeCliCommandHandler,
    reopenRunHandler,
    runAgentSessionHandler,
    readSessionTitleHandler,
    ...channelHandlers,
    postToFeed,
    nameUser,
    setUpClaude,
    makeBotFolder,
    listBotFiles,
    applyBotChoices,
    hideAppFromRail,
    showAppInRail,
  ],
  processManagers: { applyBotChoices: applyBotChoicesManager },
  cacheProjections: [feed, setup, activity, rail],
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
  mcp: { tools: [commands.PostToFeed] },
  ui: [
    {
      port: Number(process.env.BOTBOOK_UI_PORT ?? 4472),
      entrypoint: "./ui/botbook",
      snapshots: {
        feed,
        setup,
        activity,
        rail,
        tables,
        news: frontPage,
        ...channelSnapshots,
      },
    },
  ],
} satisfies StelisConfig;
