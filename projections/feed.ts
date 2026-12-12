import { eventUnion, projection, type Envelope } from "stelisjs/events";
import type { z } from "zod";
import type { Slide } from "../commands/gallery.ts";
import { Posted } from "../events/events.ts";

export const FeedEvent = eventUnion(Posted);
export type FeedEvent = z.infer<typeof FeedEvent>;

export interface Post {
  bot: string;
  text: string;
  gallery?: Slide[];
  channelId: string;
  messageId: string;
  postedAt: string;
}

export interface Feed {
  posts: Post[];
}

export const emptyFeed = (): Feed => ({ posts: [] });

export function reduceFeed(
  feed: Feed,
  { payload }: FeedEvent,
  { timestamp }: Envelope,
): Feed {
  return {
    posts: [{ ...payload, postedAt: timestamp.toISOString() }, ...feed.posts],
  };
}

export const feed = projection(FeedEvent, {
  initial: emptyFeed,
  reduce: reduceFeed,
});
