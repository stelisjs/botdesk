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
import { claude } from "./bots/bots.ts";
import * as commands from "./commands/commands.ts";
import * as events from "./events/events.ts";
import postToFeed from "./handlers/postToFeed.ts";
import { feed } from "./projections/feed.ts";

export default {
  api: local({
    db: process.env.BOTBOOK_DB,
    port: Number(process.env.BOTBOOK_PORT ?? 4470),
  }),
  events,
  commands,
  handlers: [
    executeCliCommandHandler,
    reopenRunHandler,
    runAgentSessionHandler,
    readSessionTitleHandler,
    ...channelHandlers,
    postToFeed,
  ],
  cacheProjections: [feed],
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
      snapshots: { feed, ...channelSnapshots },
    },
  ],
} satisfies StelisConfig;
