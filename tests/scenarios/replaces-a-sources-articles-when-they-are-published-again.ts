import type { Scenario } from "stelisjs/testing";
import { articleId } from "../../apps/news/articleId.ts";
import { PublishArticles } from "../../apps/news/commands.ts";
import { EditionPublished } from "../../apps/news/events.ts";
import { newsPage } from "../../apps/news/projection.ts";
import type { NewArticle } from "../../apps/news/schema.ts";
import { source } from "../given.ts";

const named = (article: NewArticle) => ({
  ...article,
  id: articleId(article.link),
});

const evening = [
  {
    title: "Stelis 0.2 is out",
    description: "Plugins can now carry their own pages.",
    picture: "https://example.com/stelis.png",
    link: "https://example.com/stelis",
    priority: 1,
  },
];

export default {
  description:
    "articles published again for a source replace the ones it had, and no bot need publish them",
  given: [
    source(),
    EditionPublished.create({
      source: "example-com",
      articles: [
        named({
          title: "Stelis 0.2 is due this week",
          description: "The release notes are in review.",
          picture: "https://example.com/stelis.png",
          link: "https://example.com/stelis",
          priority: 1,
        }),
        named({
          title: "A talk on process managers",
          description: "The recording is online.",
          picture: "https://example.com/talk.jpg",
          link: "https://example.com/talk",
          priority: 3,
        }),
      ],
      bot: "scout",
    }),
  ],
  when: [PublishArticles.create({ source: "example-com", articles: evening })],
  expectProjection: [
    newsPage,
    { editions: { "example-com": { articles: evening.map(named) } } },
  ],
} satisfies Scenario;
