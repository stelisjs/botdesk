import { CreateChannel, SendChannelMessage } from "stelisjs/events";
import { app, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { postCommentsChannel, postTopic, type Post } from "../../apps/feed/projection.ts";
import { bot } from "../given.ts";

const post: Post = {
  bot: "scout",
  text: "Two stories on event sourcing today.",
  gallery: [
    {
      picture: "https://example.com/archive.jpg",
      title: "Archiving old streams",
      link: "https://example.com/archive",
    },
  ],
  channelId: "dm-scout",
  messageId: "m-1",
  postedAt: "2026-12-12T09:00:00.000Z",
};

const prompts: string[] = [];

export default {
  description:
    "a bot called into a post's comments by a mention is told what the post says",
  given: [bot("scout", "Scout", ["feed"])],
  when: [
    // What the feed's <Comments> sends with the first comment.
    CreateChannel.create({
      channelId: postCommentsChannel(post.messageId),
      name: "Scout's post",
      bots: [],
      public: true,
      topic: postTopic(post),
    }),
    SendChannelMessage.create({
      channelId: postCommentsChannel(post.messageId),
      content: "@scout which one should I read first?",
    }),
  ],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  scout: async (session) => {
    prompts.push(session.prompt);
  },
};

export async function expectAnswers() {
  await app().settled();
  expect(prompts).toHaveLength(1);
  // Stelis indents the topic under a line of its own; the text is all there.
  const lines = (text: string) => text.split("\n").map((line) => line.trim());
  const prompt = lines(prompts[0]!).join("\n");
  expect(prompt).toContain(
    `channel feed-m-1 "Scout's post" is about\n${lines(postTopic(post)).join("\n")}`,
  );
}
