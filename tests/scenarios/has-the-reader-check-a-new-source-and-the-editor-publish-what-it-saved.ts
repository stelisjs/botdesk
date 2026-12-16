import { chatProjection, type BotToolResult } from "stelisjs";
import { app, state, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect, vi } from "vitest";
import { AddSource, PublishArticles } from "../../apps/news/commands.ts";
import { Query, SaveEntries } from "../../apps/news/database/commands.ts";
import { newsPage } from "../../apps/news/projection.ts";
import { madeBot } from "../given.ts";

const told: Record<string, string[]> = { reader: [], editor: [] };
const found: BotToolResult[] = [];

const article = (name: string, position: number) => ({
  link: `https://example.com/${name}`,
  source: "example-com",
  title: `You won't believe this ${name}`,
  summary: "Find out more inside.",
  picture: `https://example.com/${name}.jpg`,
  position,
  featured: position === 1,
  priority: position,
});

export default {
  description:
    "a new source has the reader told to check it, and once the saves of its articles have stopped the editor is told once to publish that source",
  given: [
    ...madeBot("reader", "reader", "News Reader"),
    ...madeBot("editor", "editor", "News Editor"),
  ],
  when: [],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  reader: async (session) => {
    told.reader!.push(session.messages.at(-1)!.content);
    await session.tool(SaveEntries, {
      table: "articles",
      entries: [article("bridge", 1)],
    });
    await session.tool(SaveEntries, {
      table: "articles",
      entries: [article("museum", 2)],
    });
  },
  editor: async (session) => {
    const message = session.messages.at(-1)!.content;
    told.editor!.push(message);
    found.push(
      await session.tool(Query, {
        sql: /`(select [^`]+)`/.exec(message)![1]!.replace("*", "link"),
      }),
    );
    await session.tool(PublishArticles, {
      source: "example-com",
      articles: [
        {
          title: "Harbour bridge reopens to trams",
          description: "The first tram crossed at six this morning.",
          picture: "https://example.com/bridge.jpg",
          link: "https://example.com/bridge",
          priority: 1,
        },
      ],
    });
  },
};

export async function expectAnswers() {
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: ["setTimeout", "clearTimeout", "Date"],
  });
  try {
    // Sent with the clock faked, so the wait for the saves to stop runs on it.
    await app().send(
      AddSource.create({ url: "https://example.com", layout: "front-page" }),
    );
    await app().settled();
    expect(told.reader).toEqual([
      "Check the source example.com (id `example-com`, https://example.com) now, as `news.ListSources` says.",
    ]);
    expect(told.editor).toEqual([]);

    await vi.advanceTimersByTimeAsync(31_000);
    await app().settled();
  } finally {
    vi.useRealTimers();
  }

  expect(told.editor).toEqual([
    "Articles of the source example.com (id `example-com`, https://example.com) were saved to the table `articles`. Publish the source with `news.PublishArticles`. Read its articles with `news.Query`: `select * from articles where source = 'example-com' order by priority, position`.",
  ]);
  // Each telling names its source beside its text, for the page to say what a bot is at work on.
  const { chats, direct } = state(chatProjection);
  expect(
    ["reader", "editor"].map((bot) =>
      chats[direct[bot]!]!.flatMap(({ data }) => (data ? [data] : [])),
    ),
  ).toEqual([
    [{ newsSource: "example-com" }],
    [{ newsSource: "example-com" }],
  ]);
  expect(found).toEqual([
    {
      result: {
        rows: [
          { link: "https://example.com/bridge" },
          { link: "https://example.com/museum" },
        ],
        truncated: false,
      },
    },
  ]);
  expect(state(newsPage).editions["example-com"]).toMatchObject({
    bot: "editor",
    articles: [{ title: "Harbour bridge reopens to trams" }],
  });
}
