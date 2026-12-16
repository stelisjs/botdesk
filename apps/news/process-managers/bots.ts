import { defineProcessManager } from "stelisjs";
import { AppEnabled } from "../../../events/events.ts";
import { publishMessage } from "../bots.ts";
import { CheckSource, MakeBots } from "../commands.ts";
import { EntrySaved } from "../database/events.ts";
import { SourceAdded } from "../events.ts";
import { FOUND } from "../found.ts";
import { newsPage } from "../projection.ts";
import { tell } from "../tell.ts";

/** How long the saves to a source's articles have to stop before the editor is told. */
export const QUIET_MS = 30_000;

/** The app is in use from the moment the user turns it on, and its bots are made then. */
export const makeBotsWhenEnabled = defineProcessManager({
  trigger: AppEnabled,
  where: ({ payload: { app } }) => app === "news",
  handler: async (_, { sendCommand }) => {
    await sendCommand(MakeBots.create({}));
  },
});

/**
 * A new source is checked at once. A Botdesk where News was in use before the app made bots gets
 * them with its first source.
 */
export const checkNewSource = defineProcessManager({
  trigger: SourceAdded,
  handler: async ({ payload: { id } }, { getState, sendCommand }) => {
    await sendCommand(MakeBots.create({}));
    if ((await getState(newsPage)).bots.reader !== undefined) {
      await sendCommand(CheckSource.create({ id }));
    }
  },
});

const savedFor = (fields: Record<string, unknown>) =>
  typeof fields["source"] === "string" ? fields["source"] : undefined;

/**
 * Tells the editor to publish a source once the saves of its articles have stopped. The reader
 * saves a source in one call or in several, and each telling starts a paid session, so a burst of
 * saves is told once.
 */
export const publishFound = defineProcessManager({
  trigger: EntrySaved,
  where: ({ payload: { table, fields } }) =>
    table === FOUND.name && savedFor(fields) !== undefined,
  concurrency: { key: ({ payload }) => savedFor(payload.fields) ?? "" },
  debounce: QUIET_MS,
  handler: async ({ payload: { fields } }, ctx) => {
    const { sources, editions, bots } = await ctx.getState(newsPage);
    const source = sources.find(({ id }) => id === savedFor(fields));
    if (source === undefined || bots.editor === undefined) {
      return;
    }
    await tell(
      bots.editor,
      source,
      publishMessage(source, editions[source.id]?.publishedAt),
      ctx,
    );
  },
});
