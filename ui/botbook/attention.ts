import type { ChatEntry, Chats } from "stelisjs/react";
import type { Said } from "../../projections/activity.ts";

/** A conversation: one channel. */
export interface Place {
  channel: string;
}

/** A bot session still running, and what it is on. */
export interface Running extends Place {
  runId: string;
  bot?: string;
  /** What you asked for: your last message in the channel. */
  title?: string;
  /** The tool it is running now, by its one-line summary, when the conversation ends with one. */
  activity?: string;
}

/** Something said in a conversation, as the Activity column shows it. */
export interface Posting extends Place {
  messageId: string;
  /** The bot whose face the row shows: who said it, or the bot you said it to. */
  bot?: string;
  /** "Scout posted in #research", "You posted to Scout", "Scout posted to you". */
  headline: string;
  /** The first line of what was said. */
  snippet: string;
  saidAt: string;
}

const said = (entry: ChatEntry) =>
  (entry.from === "user" || entry.from === "bot") &&
  entry.notice === undefined &&
  entry.text.trim() !== "";

/** The last paragraph of a message, without its Markdown marks. */
export function lastLine(text: string): string {
  const lines = text
    .split("\n")
    .map((line) =>
      line
        .replace(/^\s*(#+|>|[-*+]|\d+\.)\s+/, "")
        .replace(/[*_`]/g, "")
        .trim(),
    )
    .filter((line) => line !== "");
  return lines.at(-1) ?? "";
}

export const firstLine = (text: string) =>
  lastLine(text.split("\n").find((line) => line.trim() !== "") ?? "");

const botOfRun = (chats: Chats, channel: string, runId: string) =>
  chats.sessions[channel]?.find((session) => session.runId === runId)?.bot ??
  Object.entries(chats.direct).find(([, direct]) => direct === channel)?.[0];

/** Each bot session still running, in the order they started. */
export function runningNow(chats: Chats): Running[] {
  return Object.entries(chats.running).map(([runId, channel]) => {
    const entries = chats.chats[channel] ?? [];
    const asked = entries
      .filter((entry) => entry.from === "user" && said(entry))
      .at(-1)?.text;
    const latest = entries.at(-1);
    return {
      runId,
      channel,
      bot: botOfRun(chats, channel, runId),
      title: asked === undefined ? undefined : firstLine(asked),
      activity:
        latest?.tool?.status === "running" ? latest.text : undefined,
    };
  });
}

const nameOf = (chats: Chats, bot: string) => chats.instances[bot]?.name ?? bot;

const directOf = (chats: Chats, channel: string) =>
  Object.entries(chats.direct).find(([, direct]) => direct === channel)?.[0];

/** Who said each latest message and where, the latest first. */
export function postings(chats: Chats, latest: readonly Said[]): Posting[] {
  return latest.map(({ channelId, messageId, bot, text, saidAt }) => {
    const channel = chats.channels.find((each) => each.channelId === channelId);
    const direct = directOf(chats, channelId);
    const who = bot === undefined ? "You" : nameOf(chats, bot);
    const where =
      channel !== undefined
        ? `in #${channel.name}`
        : direct === undefined
          ? "in a conversation"
          : bot === undefined
            ? `to ${nameOf(chats, direct)}`
            : "to you";
    return {
      channel: channelId,
      messageId,
      bot: bot ?? direct ?? channel?.bots[0]?.bot,
      headline: `${who} posted ${where}`,
      snippet: firstLine(text),
      saidAt,
    };
  });
}
