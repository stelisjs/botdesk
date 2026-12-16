import type { BotToolResult } from "stelisjs";
import {
  app,
  expectEvents,
  state,
  type FakeBot,
  type Scenario,
} from "stelisjs/testing";
import { expect } from "vitest";
import { articleId } from "../../apps/news/articleId.ts";
import { PublishArticles } from "../../apps/news/commands.ts";
import { EditionPublished } from "../../apps/news/events.ts";
import { newsPage } from "../../apps/news/projection.ts";
import type { NewArticle } from "../../apps/news/schema.ts";
import { ask, bot, directMessage, source } from "../given.ts";

const articles: NewArticle[] = [
  {
    title: "A library folds a million events a second",
    description: "Its author says most of the gain came from one index.",
    picture: "https://example.com/library.png",
    link: "https://example.com/library",
    priority: 2,
  },
  {
    title: "Archiving old streams without downtime",
    description: "A team moved four years of events to cold storage.",
    picture: "https://example.com/archive.jpg",
    link: "https://example.com/archive",
    priority: 1,
    section: "Operations",
  },
];

const answers: BotToolResult[] = [];

export default {
  description:
    "a bot that uses the news app publishes the articles of a source, and they are that source's page, each with the id its link gives it and the section it names",
  given: [
    bot("scout", "Scout", ["news"]),
    ...directMessage("scout", "Scout"),
    source(),
  ],
  when: [ask("scout", "Publish this week's news on event sourcing.")],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  scout: async (session) => {
    answers.push(await session.tool(PublishArticles, { source: "example-com", articles }));
  },
};

export async function expectAnswers() {
  await app().settled();
  expect(answers).toEqual([
    expect.objectContaining({ status: "done", result: { published: 2 } }),
  ]);
  expectEvents(EditionPublished, [
    { source: "example-com", articles, bot: "scout" },
  ]);
  expect(state(newsPage).editions).toEqual({
    "example-com": {
      articles: articles.map((article) => ({
        ...article,
        id: articleId(article.link),
      })),
      bot: "scout",
      publishedAt: expect.any(String),
    },
  });
}
