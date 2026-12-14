import { chatProjection } from "stelisjs";
import {
  ChannelOpened,
  SendChannelMessage,
} from "stelisjs/events";
import {
  app,
  expectEvents,
  state,
  type FakeBot,
  type Scenario,
} from "stelisjs/testing";
import { expect } from "vitest";
import { Post } from "../../apps/feed/commands.ts";
import { Posted } from "../../apps/feed/events.ts";
import { feed } from "../../apps/feed/projection.ts";
import { bot } from "../given.ts";

const POST =
  "Three write-ups on event sourcing came out this week. The one worth your time is about archiving old streams.";

export default {
  description:
    "posts what a bot sends to the feed as a message in the bot's direct message",
  given: [
    bot("scout", "Scout", ["feed"]),
    ChannelOpened.create({
      channelId: "scout-dm",
      name: "Scout",
      bots: [{ bot: "scout", notify: "all" }],
      direct: true,
    }),
  ],
  when: [
    SendChannelMessage.create({
      channelId: "scout-dm",
      content: "Find this week's write-ups and post the best one.",
    }),
  ],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  scout: async (session) => {
    await session.tool(Post, { text: POST });
  },
};

export async function expectAnswers() {
  await app().settled();
  expectEvents(Posted, [{ bot: "scout", text: POST }]);
  const { posts } = state(feed);
  expect(posts).toEqual([
    {
      bot: "scout",
      text: POST,
      channelId: expect.any(String),
      messageId: expect.any(String),
      postedAt: expect.any(String),
    },
  ]);
  const { channelId, messageId } = posts[0]!;
  const { direct, chats } = state(chatProjection);
  expect(channelId).toBe("scout-dm");
  expect(direct["scout"]).toBe(channelId);
  expect(chats[channelId]).toContainEqual(
    expect.objectContaining({
      id: messageId,
      from: "bot",
      authorId: "scout",
      text: POST,
    }),
  );
}
