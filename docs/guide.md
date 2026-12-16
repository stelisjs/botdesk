# Botdesk guide

The details the [README](../README.md) leaves out.

## Running

```sh
pnpm install
pnpm start       # the Electron window
pnpm app         # macOS: makes out/Botdesk.app, which opens that window without a terminal
pnpm server      # the server alone; open http://localhost:4472
```

`out/Botdesk.app` runs the code in this folder, so it follows the folder as it changes and works on this machine only. Drag it to the Dock or to Applications. Run `pnpm app` again after an update of Electron.

`BOTDESK_PORT` and `BOTDESK_UI_PORT` override the server port (4470) and the page port (4472), and `BOTDESK_DB` the event log, `.stelis/log.db` by default.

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

## Apps

Every app is off until you enable it on the Apps page. An app that is on has its page in the sidebar, unless you switch **Show in sidebar** off. Disabling an app keeps what it made, such as its bots and what they published.

## News

The News page shows the sites you follow, each in the layout you pick for it: a front page, a second front page with a block for each section of the site, a numbered list or a magazine grid. The sites are on the left. Add one with its address.

Two bots keep the page. Botdesk makes both when you enable News:

- **News Reader** opens a site in a browser with the Playwright server and saves each article it shows to the table `articles` of the page's database: its headline and summary as the site has them, its position, whether the site features it, and a priority from 1 to 5. It is told to check a source when you add it and when you press **Check now**.
- **News Editor** is told once the Reader's saves of a source have stopped for 30 seconds. It writes each headline again without the clickbait and each summary again with the facts, and publishes the source.

Each check and each publishing runs in a new session of its bot, so a bot always works with the tools as they are now. What a bot should remember between them belongs in its profile, not in the conversation.

The library gets a `playwright` server when it has none, since the Reader needs one. To have the sites read on a schedule, tell the News Reader, for example "check every source each morning at 7".

Hover an article for its menu. **Comment** floats the comments beside the article and marks the article until you close them.

## Tests

```sh
pnpm test
pnpm typecheck
```
