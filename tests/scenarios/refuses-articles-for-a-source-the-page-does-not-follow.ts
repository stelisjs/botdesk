import type { Scenario } from "stelisjs/testing";
import { PublishArticles } from "../../apps/news/commands.ts";
import { newsPage } from "../../apps/news/projection.ts";
import { source } from "../given.ts";

export default {
  description:
    "refuses articles for a source the page does not follow, and names the sources it does",
  given: [source(), source("https://example.org/tech")],
  when: [
    PublishArticles.create({
      source: "example",
      articles: [
        {
          title: "Harbour bridge reopens",
          description: "The first tram crossed at six this morning.",
          picture: "https://example.com/bridge.jpg",
          link: "https://example.com/bridge",
          priority: 1,
        },
      ],
    }),
  ],
  rejected:
    'There is no source "example". The sources are: example-com, example-org-tech.',
  expectProjection: [newsPage, { editions: {} }],
} satisfies Scenario;
