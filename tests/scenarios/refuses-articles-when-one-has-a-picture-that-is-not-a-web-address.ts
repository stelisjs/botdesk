import type { ToolInputError } from "stelisjs";
import { app, state, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { PublishArticles } from "../../apps/news/commands.ts";
import { newsPage } from "../../apps/news/projection.ts";
import { ask, bot, directMessage, source } from "../given.ts";

const refusals: { path: PropertyKey[]; message: string }[] = [];

export default {
  description:
    "refuses articles when one has a picture that is not a web address, and publishes none",
  given: [
    bot("scout", "Scout", ["news"]),
    ...directMessage("scout", "Scout"),
    source(),
  ],
  when: [ask("scout", "Publish this week's news on event sourcing.")],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  scout: async (session) => {
    await session
      .tool(PublishArticles, {
        source: "example-com",
        articles: [
          {
            title: "Archiving old streams without downtime",
            description: "A team moved four years of events to cold storage.",
            picture: "https://example.com/archive.jpg",
            link: "https://example.com/archive",
            priority: 1,
          },
          {
            title: "A talk on process managers",
            description: "The recording is online.",
            picture: "./talk.png",
            link: "https://example.com/talk",
            priority: 2,
          },
        ],
      })
      .catch((error: ToolInputError) => {
        refusals.push(
          ...error.issues.map(({ path, message }) => ({ path, message })),
        );
      });
  },
};

export async function expectAnswers() {
  await app().settled();
  expect(refusals).toEqual([
    {
      path: ["articles", 1, "picture"],
      message: "A picture is an http or https address.",
    },
  ]);
  expect(state(newsPage).editions).toEqual({});
}
