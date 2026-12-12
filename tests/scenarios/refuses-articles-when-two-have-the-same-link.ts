import type { Scenario } from "stelisjs/testing";
import { PublishArticles } from "../../apps/news/commands.ts";
import { frontPage } from "../../apps/news/projection.ts";

const article = (title: string) => ({
  title,
  description: "The recording is online.",
  picture: "https://example.com/talk.jpg",
  link: "https://example.com/talk",
  priority: 1,
});

export default {
  description:
    "refuses articles when two have the same link, and publishes none",
  when: [
    PublishArticles.create({
      articles: [
        article("A talk on process managers"),
        article("A talk on read models"),
      ],
    }),
  ],
  rejected:
    'Two articles have the link "https://example.com/talk". Send each article once.',
  expectProjection: [frontPage, { edition: null }],
} satisfies Scenario;
