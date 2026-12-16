# Botdesk

```sh
pnpm install
pnpm start       # the Electron window
pnpm server      # the server alone; open http://localhost:4472
```

`BOTDESK_PORT` and `BOTDESK_UI_PORT` override the server port (4470) and the page port (4472), and `BOTDESK_DB` the event log, `.stelis/log.db` by default.

`pnpm stelis` rebuilds Stelis from `~/git/orchideventsourcing`, or from `STELIS_REPO`, packs it into `vendor/` and installs it.

## Setup

The first time Botdesk opens, it asks two things: what your bots should call you, and the folder they work in. It then starts Claude Code once in that folder, so you can answer what Claude Code asks there, such as whether you trust the folder.

Botdesk writes the name in `<Botdesk folder>/CLAUDE.md`, between two `botdesk:user` comments, and leaves the rest of that file alone. Claude Code reads that file in every bot's folder, since each is inside Botdesk's. A conversation set to a folder outside Botdesk's does not get the name.

## Servers and skills

A bot's form lists the MCP servers and skills in the library of Botdesk's folder:

```
<Botdesk folder>/.botdesk/mcp.json               { "mcpServers": { "playwright": { "description": "Drives a browser", "command": "npx", "args": ["@playwright/mcp@latest", "--headless"] } } }
<Botdesk folder>/.botdesk/skills/<name>/SKILL.md
```

The ones ticked go into the bot's folder: its `.mcp.json` (without `description`) and `.claude/skills/`. Servers and skills that are not in the library are left alone, so ones added by hand keep working.

## Tests

```sh
pnpm test
pnpm typecheck
```
