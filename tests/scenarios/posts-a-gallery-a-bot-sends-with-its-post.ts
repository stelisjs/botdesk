import { chatProjection } from "stelisjs";
import { app, expectEvents, state, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { Post } from "../../apps/feed/commands.ts";
import { Posted } from "../../apps/feed/events.ts";
import { feed } from "../../apps/feed/projection.ts";
import { ask, bot, directMessage } from "../given.ts";

const TEXT = "Two stories on event sourcing today.";

const gallery = [
  {
    picture: "https://example.com/archive.jpg",
    title: "Archiving old streams without downtime",
    description: "A team moved four years of events to cold storage.",
    link: "https://example.com/archive",
  },
  {
    picture: "https://example.com/talk.jpg",
    title: "A talk on process managers",
  },
];

export default {
  description:
    "posts the gallery a bot sends with its post, and lists it in the direct message",
  given: [bot("scout", "Scout", ["feed"]), ...directMessage("scout", "Scout")],
  when: [ask("scout", "Read today's news and post the best stories.")],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  scout: async (session) => {
    await session.tool(Post, { text: TEXT, gallery });
  },
};

export async function expectAnswers() {
  await app().settled();
  expectEvents(Posted, [{ bot: "scout", text: TEXT, gallery }]);
  const [post] = state(feed).posts;
  expect(post).toMatchObject({ text: TEXT, gallery });
  expect(state(chatProjection).chats[post!.channelId]).toContainEqual(
    expect.objectContaining({
      id: post!.messageId,
      text: `${TEXT}

- **[Archiving old streams without downtime](https://example.com/archive)**: A team moved four years of events to cold storage.
- **A talk on process managers**`,
    }),
  );
}
