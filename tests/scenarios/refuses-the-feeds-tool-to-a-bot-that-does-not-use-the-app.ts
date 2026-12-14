import { app, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { Post } from "../../apps/feed/commands.ts";
import { feed } from "../../apps/feed/projection.ts";
import { ask, bot, directMessage } from "../given.ts";

const refusals: string[] = [];

export default {
  description: "a bot that does not use the feed app cannot post to the feed",
  given: [bot("chef", "Chef"), ...directMessage("chef", "Chef")],
  when: [ask("chef", "Plan the week's meals.")],
  expectProjection: [feed, { posts: [] }],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  chef: async (session) => {
    await session.tool(Post, { text: "Planned the week." }).catch((error: Error) => {
      refusals.push(error.message);
    });
  },
};

export async function expectAnswers() {
  await app().settled();
  expect(refusals).toEqual(['Bot "Chef" has no tool "feed.Post".']);
}
