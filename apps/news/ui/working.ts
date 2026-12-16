import type { ChatEntry } from "stelisjs/react";
import { useChats } from "stelisjs/react";
import { sourceOf, type Role } from "../bots.ts";
import { useNews } from "./newsStore.ts";

/** One of the app's bots at work on a source, or stopped by a session that failed. */
export interface Work {
  role: Role;
  bot: string;
  /** The bot's conversation, where its work shows. */
  channel: string;
  state: "working" | "failed";
}

/**
 * Where a bot stands with a source, from the bot's conversation. The bot is on the source the
 * last message from the app told it about. It works while a session of it runs, and it failed
 * when the conversation ends with a session that failed.
 */
export function stateOf(
  entries: readonly ChatEntry[],
  running: boolean,
  source: string,
): Work["state"] | undefined {
  const told = entries.findLast(({ data }) => sourceOf(data) !== undefined);
  if (sourceOf(told?.data) !== source) {
    return undefined;
  }
  if (running) {
    return "working";
  }
  return entries.at(-1)?.status === "failed" ? "failed" : undefined;
}

/** What the app's bot of this role is doing for the source now, if anything. */
export function useWork(role: Role, source: string): Work | undefined {
  const bot = useNews((page) => page.bots?.[role]);
  const channel = useChats((chats) =>
    bot === undefined ? undefined : chats.direct[bot],
  );
  const entries = useChats((chats) =>
    channel === undefined ? undefined : chats.chats[channel],
  );
  const running = useChats(
    (chats) =>
      channel !== undefined && Object.values(chats.running).includes(channel),
  );
  if (bot === undefined || channel === undefined) {
    return undefined;
  }
  const state = stateOf(entries ?? [], running, source);
  return state === undefined ? undefined : { role, bot, channel, state };
}
