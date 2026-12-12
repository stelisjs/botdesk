import { CreateChannel, SendChannelMessage } from "stelisjs/events";
import { app, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { articleTopic, commentsChannel } from "../../apps/news/schema.ts";
import { bot } from "../given.ts";

const article = {
  id: "bridge",
  title: "Harbour bridge reopens",
  description: `The first tram crossed at six this morning. ${"Engineers replaced every cable. ".repeat(40)}`,
  picture: "https://example.com/bridge.jpg",
  link: "https://example.com/bridge",
  priority: 1,
};

const prompts: string[] = [];

export default {
  description:
    "a bot called into an article's comments by a mention is told the whole article, however long",
  given: [bot("scout", "Scout")],
  when: [
    // What the page's <Comments> sends with the first comment.
    CreateChannel.create({
      channelId: commentsChannel(article.id),
      name: article.title,
      bots: [],
      public: true,
      topic: articleTopic(article),
    }),
    SendChannelMessage.create({
      channelId: commentsChannel(article.id),
      content: "@scout what do you make of this?",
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
    `channel news-bridge "Harbour bridge reopens" is about\n${lines(articleTopic(article)).join("\n")}`,
  );
}
