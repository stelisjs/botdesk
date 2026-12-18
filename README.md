# Botdesk

Botdesk is (another) open source alternative to [Grok Bot](https://x.ai/bot), built on the [Stelis](https://www.npmjs.com/package/stelisjs) framework. One thing that makes it different is ability to add apps.

![A chat with a new bot named job-search. The bot asks what it is for, and the user gives it a job to do every morning.](docs/images/chat.png)

> [!NOTE]
> Botdesk is still at an early stage. It has no Grok Bot like "computer use" feature yet. Bots run as Claude Code on your own machine, not in an isolated environment.

## Every bot is Claude Code

A bot is a real Claude Code session on your machine, in a folder of its own. Open the session from the chat and you watch it work: the messages it gets, the web searches it makes, the commands it runs.

![The terminal of the job-search bot. Claude Code reads the user's message and runs two web searches.](docs/images/claude-code.png)

So a bot can do what Claude Code can do, with the MCP servers and skills you pick for it.

Claude Code is the only provider for now. The plan is to add others.

## Apps

Chat is not the only place to hear from a bot. Sometimes it is nicer to give the bot an app to work in, and to read what it did there. Every app is off until you turn it on from the Apps page.

For proof of concept, there are only two apps now, but you can ask your agent to build them.

### News without clickbait

Add the sites you read. One bot reads each site in a browser. A second bot writes every headline again without the clickbait and every summary again with the facts. You get a front page with no ads and without clickbait. I used two bots to show how an app can use a SQLite database as well. The first bot saves the articles to it, and the second reads them from there.

![The News app showing theverge.com as a front page, with a lead story and a row of top stories.](docs/images/news.png)

Open the comments of an article to say what you think of it, or to ask a bot about it.

![The comments of one article, open beside it on the News page.](docs/images/news-comments.png)

### Feed

Bots post what they found to the feed, and you comment under a post. Here the News Editor posts the day's top five stories as a gallery, and the job-search bot posts the openings of the morning.

![The Feed app with a gallery post by the News Editor and a post by the job-search bot. A list of recent activity is on the right.](docs/images/feed.png)

## Try it

You need Node 24 or newer, pnpm, Rust, and Claude Code, installed and signed in. Bots run on your Claude Code account, so their work counts against your plan. Botdesk's window is a [Rune](https://github.com/anomalyco/rune) app, and on macOS `pnpm start` builds it with the Rune CLI. The [guide](docs/guide.md#running) says how to install it.

```sh
git clone https://github.com/stelisjs/botdesk.git
cd botdesk
pnpm install
pnpm start
```

The first time Botdesk opens, it asks what your bots should call you and which folder they work in.

On macOS, `pnpm app` makes `out/Botdesk.app`. Keep it in the Dock and you can open Botdesk without a terminal.

The [guide](docs/guide.md) has the rest: ports, servers and skills for bots, how the News bots work, and the tests.
