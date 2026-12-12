import {
  eventUnion,
  MAX_CHANNEL_TOPIC,
  projection,
  type Envelope,
} from "stelisjs/events";
import type { z } from "zod";
import { galleryAsList, type Slide } from "../commands/gallery.ts";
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

/**
 * The channel of a post's comments. The feed's `<Comments>` opens it, as a public channel with
 * no bots, when the first comment is sent.
 */
export const postCommentsChannel = (messageId: string) => `feed-${messageId}`;

/** What the channel of a post's comments is about, which every bot that takes a turn there is told. */
export const postTopic = ({ bot, text, gallery }: Post) =>
  [
    `The user's comments on a post @${bot} made to the feed.`,
    text,
    ...(gallery === undefined ? [] : [galleryAsList(gallery)]),
  ]
    .join("\n\n")
    .slice(0, MAX_CHANNEL_TOPIC);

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
