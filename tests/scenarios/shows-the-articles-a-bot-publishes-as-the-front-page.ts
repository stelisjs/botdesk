import type { BotToolResult } from "stelisjs";
import {
  app,
  expectEvents,
  state,
  type FakeBot,
  type Scenario,
} from "stelisjs/testing";
import { expect } from "vitest";
import { PublishArticles } from "../../apps/news/commands.ts";
import { EditionPublished } from "../../apps/news/events.ts";
import { frontPage } from "../../apps/news/projection.ts";
import type { NewArticle } from "../../apps/news/schema.ts";
import { ask, bot, directMessage } from "../given.ts";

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
    id: "archiving-streams",
    description: "A team moved four years of events to cold storage.",
    picture: "https://example.com/archive.jpg",
    link: "https://example.com/archive",
    priority: 1,
  },
];

const answers: BotToolResult[] = [];

export default {
  description:
    "a bot that uses the news app publishes articles, and they are the front page, each with the id it gave or a new one",
  given: [bot("scout", "Scout", ["news"]), ...directMessage("scout", "Scout")],
  when: [ask("scout", "Publish this week's news on event sourcing.")],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  scout: async (session) => {
    answers.push(await session.tool(PublishArticles, { articles }));
  },
};

export async function expectAnswers() {
  await app().settled();
  const { edition } = state(frontPage);
  const ids = edition!.articles.map(({ id }) => id);
  expect(ids).toEqual([
    expect.stringMatching(/^[0-9a-f-]{36}$/),
    "archiving-streams",
  ]);
  expect(answers).toEqual([
    expect.objectContaining({ status: "done", result: { published: 2, ids } }),
  ]);
  expectEvents(EditionPublished, [{ articles, bot: "scout" }]);
  expect(edition).toEqual({
    articles: articles.map((article, index) => ({ ...article, id: ids[index] })),
    bot: "scout",
    publishedAt: expect.any(String),
  });
}
