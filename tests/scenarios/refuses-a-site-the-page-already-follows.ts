import type { Scenario } from "stelisjs/testing";
import { AddSource } from "../../apps/news/commands.ts";
import { newsPage } from "../../apps/news/projection.ts";
import { source } from "../given.ts";

export default {
  description:
    "refuses a site the page already follows, whatever its address has before the site's name or after its path",
  given: [source("https://example.com/news", "front-page", "Example")],
  when: [
    AddSource.create({ url: "https://www.example.com/news/", layout: "list" }),
  ],
  rejected: "You already follow https://example.com/news as Example.",
  expectProjection: [newsPage, { sources: [{ id: "example-com-news" }] }],
} satisfies Scenario;
