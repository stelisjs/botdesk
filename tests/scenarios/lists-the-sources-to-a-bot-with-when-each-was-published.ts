import type { BotToolResult } from "stelisjs";
import { app, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { ListSources } from "../../apps/news/commands.ts";
import { EditionPublished } from "../../apps/news/events.ts";
import { ask, directMessage, newsBot, source } from "../given.ts";

const listed: BotToolResult[] = [];

export default {
  description:
    "a bot that uses the news app lists the sources, each with its layout, when it was added and, once published, when",
  given: [
    newsBot("reader", "Reader"),
    ...directMessage("reader", "Reader"),
    source("https://example.com", "front-page", "Example"),
    source("https://example.org/tech", "list"),
    EditionPublished.create({ source: "example-com", articles: [] }),
  ],
  when: [ask("reader", "Which sites do I follow?")],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  reader: async (session) => {
    listed.push(await session.tool(ListSources, {}));
  },
};

export async function expectAnswers() {
  await app().settled();
  expect(listed).toEqual([
    {
      result: {
        sources: [
          {
            id: "example-com",
            name: "Example",
            url: "https://example.com",
            layout: "front-page",
            addedAt: expect.any(String),
            publishedAt: expect.any(String),
          },
          {
            id: "example-org-tech",
            name: "example.org",
            url: "https://example.org/tech",
            layout: "list",
            addedAt: expect.any(String),
          },
        ],
      },
    },
  ]);
}
