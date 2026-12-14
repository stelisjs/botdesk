import type { ToolInputError } from "stelisjs";
import { app, state, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { Post } from "../../apps/feed/commands.ts";
import { feed } from "../../apps/feed/projection.ts";
import { ask, bot, directMessage } from "../given.ts";

const refusals: { path: PropertyKey[]; message: string }[] = [];

export default {
  description:
    "refuses a post whose gallery has a picture that is not a web address",
  given: [bot("scout", "Scout", ["feed"]), ...directMessage("scout", "Scout")],
  when: [ask("scout", "Post today's stories.")],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  scout: async (session) => {
    await session
      .tool(Post, {
        text: "Two stories today.",
        gallery: [
          { picture: "https://example.com/archive.jpg", title: "Archiving" },
          { picture: "./talk.png", title: "A talk" },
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
      path: ["gallery", 1, "picture"],
      message: "A picture is an http or https address.",
    },
  ]);
  expect(state(feed).posts).toEqual([]);
}
