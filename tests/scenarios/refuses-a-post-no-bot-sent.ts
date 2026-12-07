import type { Scenario } from "stelisjs/testing";
import { PostToFeed } from "../../commands/commands.ts";
import { feed } from "../../projections/feed.ts";

export default {
  description: "refuses a post that no bot sent",
  when: [PostToFeed.create({ text: "Planned the week." })],
  rejected: "Only a bot posts to the feed.",
  expectProjection: [feed, { posts: [] }],
} satisfies Scenario;
