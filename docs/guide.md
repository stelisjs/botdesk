# Botdesk guide

The details the [README](../README.md) leaves out.

## Running

```sh
pnpm install
pnpm start       # Botdesk's window
pnpm app         # macOS: makes out/Botdesk.app, which opens that window without a terminal
pnpm server      # the server alone; open http://localhost:4472
```

The window is a [Rune](https://github.com/anomalyco/rune) app in `desktop/`, written in Rust. It starts the server, shows its page in a web view, and stops the server when it quits. On macOS, `pnpm start` and `pnpm app` build it with the Rune CLI, which they need on the PATH:

```sh
git clone https://github.com/anomalyco/rune && cd rune
git checkout 1a39fbcf4538616f6f8981245b47b65c7a91c5bd
cargo install --locked --path crates/rune-cli
```

The first build takes a few minutes. Keep the CLI at the revision `desktop/Cargo.toml` pins.

`out/Botdesk.app` runs the code in this folder, so it follows the folder as it changes and works on this machine only. Drag it to the Dock or to Applications. Run `pnpm app` again after a change in `desktop/`.

On Windows and Linux, Rune has no web view for the page yet, so the window opens the page in your browser. The browser has no folder picker, so type the folder's path in the setup.

The page in the window can be inspected with Safari: turn on **Show features for web developers** in Safari's settings, then pick Botdesk in Safari's **Develop** menu.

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
