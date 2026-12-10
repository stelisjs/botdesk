import {
  channelHandlers,
  channelSnapshots,
  executeCliCommandHandler,
  local,
  readSessionTitleHandler,
  reopenRunHandler,
  runAgentSessionHandler,
  type StelisConfig,
} from "stelisjs";
import { table } from "./apps/database/plugin.ts";
import { tables } from "./apps/database/projection.ts";
import { claude } from "./bots/bots.ts";
import * as commands from "./commands/commands.ts";
import * as events from "./events/events.ts";
import listBotFiles from "./handlers/listBotFiles.ts";
import makeBotFolder from "./handlers/makeBotFolder.ts";
import postToFeed from "./handlers/postToFeed.ts";
import setUpClaude from "./handlers/setUpClaude.ts";
import { makeBotFolder as makeBotFolderManager } from "./process-managers/makeBotFolder.ts";
import { activity } from "./projections/activity.ts";
import { feed } from "./projections/feed.ts";
import { setup } from "./projections/setup.ts";

export default {
  api: local({
    db: process.env.BOTBOOK_DB,
    port: Number(process.env.BOTBOOK_PORT ?? 4470),
  }),
  events,
  commands,
  plugins: [table],
  handlers: [
    executeCliCommandHandler,
    reopenRunHandler,
    runAgentSessionHandler,
    readSessionTitleHandler,
    ...channelHandlers,
    postToFeed,
    setUpClaude,
    makeBotFolder,
    listBotFiles,
  ],
  processManagers: { makeBotFolder: makeBotFolderManager },
  cacheProjections: [feed, setup, activity],
  agents: {
    claude: {
      allowedTools: [
        "WebSearch",
        "WebFetch",
        "Read",
        "Write",
        "Edit",
        "Glob",
        "Grep",
      ],
    },
  },
  dynamicBotTemplates: [claude],
  mcp: { tools: [commands.PostToFeed] },
  ui: [
    {
      port: Number(process.env.BOTBOOK_UI_PORT ?? 4472),
      entrypoint: "./ui/botbook",
      snapshots: { feed, setup, activity, tables, ...channelSnapshots },
    },
  ],
} satisfies StelisConfig;
