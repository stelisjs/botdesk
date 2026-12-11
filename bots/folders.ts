import { z } from "zod";

/** A file or folder in a bot's folder, as its Files tab lists it. */
export const BotFile = z.object({
  name: z.string(),
  folder: z.boolean(),
  /** In bytes. */
  size: z.number(),
  /** When it last changed, as an ISO string. */
  modified: z.string(),
});
export type BotFile = z.infer<typeof BotFile>;

/** `Job Hunter` works in `job-hunter`. */
export const folderName = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "bot";

/** The folder of the bot's direct message: a bot's folder. */
export const folderOf = (
  chats: { direct: Record<string, string>; directories: Record<string, string> },
  bot: string,
): string | undefined => {
  const channel = chats.direct[bot];
  return channel === undefined ? undefined : chats.directories[channel];
};

const names = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((each): each is string => typeof each === "string")
    : [];

/** The servers and skills ticked in a bot's form, as the chat last saved them. */
export const choicesOf = (
  chats: { instances: Record<string, { config: Record<string, unknown> }> },
  bot: string,
) => {
  const config = chats.instances[bot]?.config ?? {};
  return { servers: names(config.servers), skills: names(config.skills) };
};
