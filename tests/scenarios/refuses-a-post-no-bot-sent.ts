import type { Scenario } from "stelisjs/testing";
import { Post } from "../../apps/feed/commands.ts";
import { feed } from "../../apps/feed/projection.ts";

export default {
  description: "refuses a post that no bot sent",
  when: [Post.create({ text: "Planned the week." })],
  rejected: "Only a bot posts to the feed.",
  expectProjection: [feed, { posts: [] }],
} satisfies Scenario;
