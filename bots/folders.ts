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
