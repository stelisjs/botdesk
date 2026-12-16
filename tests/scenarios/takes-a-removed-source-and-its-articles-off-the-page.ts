import type { Scenario } from "stelisjs/testing";
import { RemoveSource } from "../../apps/news/commands.ts";
import { EditionPublished } from "../../apps/news/events.ts";
import { newsPage } from "../../apps/news/projection.ts";
import { source } from "../given.ts";

const article = {
  id: "bridge",
  title: "Harbour bridge reopens",
  description: "The first tram crossed at six this morning.",
  picture: "https://example.com/bridge.jpg",
  link: "https://example.com/bridge",
  priority: 1,
};

export default {
  description:
    "a removed source leaves the page with its articles, and the other sources keep theirs",
  given: [
    source(),
    source("https://example.org"),
    EditionPublished.create({ source: "example-com", articles: [article] }),
    EditionPublished.create({ source: "example-org", articles: [article] }),
  ],
  when: [RemoveSource.create({ id: "example-com" })],
  expectProjection: [
    newsPage,
    {
      sources: [{ id: "example-org" }],
      editions: { "example-org": { articles: [article] } },
    },
  ],
} satisfies Scenario;
