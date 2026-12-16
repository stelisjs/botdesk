import type { ToolInputError } from "stelisjs";
import { app, state, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { PublishArticles } from "../../apps/news/commands.ts";
import { newsPage } from "../../apps/news/projection.ts";
import { ask, bot, directMessage, source } from "../given.ts";

const refusals: { path: PropertyKey[]; message: string }[] = [];

export default {
  description:
    "refuses articles when one has no link to the original article, tells the bot which, and publishes none",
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
          // A bot can send what the type does not allow.
          {
            title: "A talk on process managers",
            description: "The recording is online.",
            picture: "https://example.com/talk.jpg",
            priority: 2,
          } as never,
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
      path: ["articles", 1, "link"],
      message:
        "An article needs a link to the original article. Give its http or https address.",
    },
  ]);
  expect(state(newsPage).editions).toEqual({});
}
