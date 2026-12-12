import type { Scenario } from "stelisjs/testing";
import { PublishArticles } from "../../apps/news/commands.ts";
import { frontPage } from "../../apps/news/projection.ts";

const article = (id: string, title: string) => ({
  id,
  title,
  description: "The recording is online.",
  picture: "https://example.com/talk.jpg",
  link: "https://example.com/talk",
  priority: 1,
});

export default {
  description: "refuses articles when two have the same id, and publishes none",
  when: [
    PublishArticles.create({
      articles: [
        article("talk", "A talk on process managers"),
        article("talk", "A talk on read models"),
      ],
    }),
  ],
  rejected: 'Two articles have the id "talk". Give each article its own id.',
  expectProjection: [frontPage, { edition: null }],
} satisfies Scenario;
