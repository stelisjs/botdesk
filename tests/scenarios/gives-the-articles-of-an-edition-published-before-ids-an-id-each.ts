import type { Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { EditionPublished } from "../../apps/news/events.ts";

export default {
  description:
    "an edition published before articles had ids reads with an id for each article, the same every time",
  when: [],
} satisfies Scenario;

const stored = {
  articles: [
    {
      title: "Archiving old streams, without downtime!",
      description: "A team moved four years of events to cold storage.",
      priority: 1,
    },
    {
      title: "Archiving old streams, without downtime!",
      description: "The same headline a second time.",
      priority: 2,
    },
  ],
  bot: "scout",
};

export async function expectAnswers() {
  const read = () =>
    EditionPublished.schema.parse(EditionPublished.upcast[1]!(stored));
  expect(EditionPublished.version).toBe(2);
  expect(read()).toEqual({
    articles: [
      { ...stored.articles[0], id: "1-archiving-old-streams-without-downtime" },
      { ...stored.articles[1], id: "2-archiving-old-streams-without-downtime" },
    ],
    bot: "scout",
  });
  expect(read()).toEqual(read());
}
