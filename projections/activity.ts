import {
  ChannelMessageReceived,
  ChannelMessageSent,
  eventUnion,
  projection,
  type Envelope,
} from "stelisjs/events";
import type { z } from "zod";

export const ActivityEvent = eventUnion(
  ChannelMessageReceived,
  ChannelMessageSent,
);
export type ActivityEvent = z.infer<typeof ActivityEvent>;

/** The last thing said in a conversation, and when. */
export interface Said {
  channelId: string;
  messageId: string;
  /** The bot that said it; absent when you did. */
  bot?: string;
  text: string;
  saidAt: string;
}

/** The conversations something was said in, the latest first, one entry each. */
export interface Activity {
  latest: Said[];
}

export const ACTIVITY_LIMIT = 20;

export const emptyActivity = (): Activity => ({ latest: [] });

function saidOf(event: ActivityEvent): Omit<Said, "saidAt"> | undefined {
  switch (event.type) {
    case ChannelMessageReceived.name: {
      const { channelId, messageId, content } = event.payload;
      return { channelId, messageId, text: content };
    }
    case ChannelMessageSent.name: {
      const { channelId, messageId, content, authorId, notice } = event.payload;
      return notice === undefined
        ? { channelId, messageId, bot: authorId, text: content }
        : undefined;
    }
  }
}

export function reduceActivity(
  activity: Activity,
  event: ActivityEvent,
  { timestamp }: Envelope,
): Activity {
  const said = saidOf(event);
  if (said === undefined || said.text.trim() === "") {
    return activity;
  }
  return {
    latest: [
      { ...said, saidAt: timestamp.toISOString() },
      ...activity.latest.filter((each) => each.channelId !== said.channelId),
    ].slice(0, ACTIVITY_LIMIT),
  };
}

export const activity = projection(ActivityEvent, {
  initial: emptyActivity,
  reduce: reduceActivity,
});
