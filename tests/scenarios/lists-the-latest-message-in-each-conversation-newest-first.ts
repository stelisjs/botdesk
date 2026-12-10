import { app, state, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { activity } from "../../projections/activity.ts";
import { ask, bot, directMessage } from "../given.ts";

export default {
  description:
    "lists the latest message in each conversation, newest first, with when it was said",
  given: [
    bot("scout", "Scout"),
    ...directMessage("scout", "Scout"),
    bot("chef", "Chef"),
    ...directMessage("chef", "Chef"),
  ],
  when: [
    ask("scout", "Find this week's write-ups."),
    ask("chef", "What's for dinner?"),
  ],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  scout: async (session) => {
    await session.say("Found three.", { done: true });
  },
  chef: async () => {},
};

export async function expectAnswers() {
  await app().settled();
  const { latest } = state(activity);
  expect(latest.map(({ channelId }) => channelId).sort()).toEqual([
    "chef-dm",
    "scout-dm",
  ]);
  expect(latest).toContainEqual({
    channelId: "scout-dm",
    messageId: expect.any(String),
    bot: "scout",
    text: "Found three.",
    saidAt: expect.any(String),
  });
  expect(latest).toContainEqual({
    channelId: "chef-dm",
    messageId: expect.any(String),
    text: "What's for dinner?",
    saidAt: expect.any(String),
  });
  const times = latest.map(({ saidAt }) => saidAt);
  expect(times).toEqual([...times].sort().reverse());
}
