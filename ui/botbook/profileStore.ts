import {
  defineUiHandler,
  eventUnion,
  ListPlugins,
  OpenChannel,
  OpenChatWindow,
  ShowChat,
  uiCommand,
  uiEvent,
  UpdateDynamicBot,
  type CommandOutcome,
} from "stelisjs/events";
import { createStore } from "stelisjs/react";
import { z } from "zod";
import { BotFile } from "../../bots/folders.ts";
import { ListBotFiles, MakeBotFolder } from "../../commands/commands.ts";

/** A plugin with tools, which a bot turns on as an app. */
export const Plugin = z.object({
  name: z.string(),
  description: z.string().optional(),
  tools: z.array(z.string()),
});
export type Plugin = z.infer<typeof Plugin>;

const Listing = z.object({
  bot: z.string(),
  /** The directory listed, relative to the bot's folder; "" is the folder. */
  path: z.string(),
  folder: z.string(),
  entries: z.array(BotFile),
});
export type Listing = z.infer<typeof Listing>;

export const listingKey = ({ bot, path }: { bot: string; path: string }) =>
  `${bot}\n${path}`;

const Part = z.enum(["profile", "apps", "files"]);
type Part = z.infer<typeof Part>;

export const MessageBot = uiCommand(
  "MessageBot",
  z.object({
    bot: z.string().min(1),
    /** The bot's direct message, when it has one. */
    channel: z.string().min(1).optional(),
  }),
);

export const EditBot = uiCommand(
  "EditBot",
  z.object({ bot: z.string().min(1) }),
);

export const NewBot = uiCommand("NewBot", z.object({}));

export const ListApps = uiCommand("ListApps", z.object({}));

/** Saves the bot's settings as they are, with `plugins` its new apps. */
export const SwitchApp = uiCommand("SwitchApp", UpdateDynamicBot.schema);

export const LoadFiles = uiCommand(
  "LoadFiles",
  z.object({ bot: z.string().min(1), path: z.string() }),
);

export const MakeFolder = uiCommand(
  "MakeFolder",
  z.object({ bot: z.string().min(1), name: z.string().min(1) }),
);

export const AppsListed = uiEvent(
  "AppsListed",
  z.object({ plugins: z.array(Plugin) }),
);

export const FilesListed = uiEvent("FilesListed", Listing);

export const ProfileRefused = uiEvent(
  "ProfileRefused",
  z.object({ part: Part.default("profile"), reason: z.string() }),
);

export const ProfileCleared = uiEvent(
  "ProfileCleared",
  z.object({ part: Part }),
);

const reasonOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

/** Sends the command and throws its reason when it is not done. */
async function done(
  sending: Promise<CommandOutcome>,
  otherwise: string,
): Promise<CommandOutcome["result"]> {
  const outcome = await sending;
  if (outcome.status !== "done") {
    throw new Error(outcome.reason ?? otherwise);
  }
  return outcome.result;
}

export const messageBot = defineUiHandler({
  trigger: MessageBot,
  handler: async ({ payload: { bot, channel } }, { sendCommand }) => {
    const opened =
      channel ??
      (await done(sendCommand(OpenChannel.create({ bot })), "The chat did not open."))
        ?.["channelId"];
    if (typeof opened !== "string") {
      throw new Error("The chat did not open.");
    }
    await sendCommand(OpenChatWindow.create({ channel: opened }));
  },
});

export const editBot = defineUiHandler({
  trigger: EditBot,
  handler: async ({ payload: { bot } }, { sendCommand }) => {
    await sendCommand(ShowChat.create({ screen: "chat", bot, settings: true }));
  },
});

export const newBot = defineUiHandler({
  trigger: NewBot,
  handler: async (_, { sendCommand }) => {
    await sendCommand(ShowChat.create({ screen: "chat", newBot: true }));
  },
});

export const listApps = defineUiHandler({
  trigger: ListApps,
  handler: async (_, { query, emit }) => {
    try {
      const listed = z
        .object({ plugins: z.array(Plugin) })
        .parse(await query(ListPlugins.create({})));
      await emit(
        AppsListed.create({
          plugins: listed.plugins.filter(({ tools }) => tools.length > 0),
        }),
      );
    } catch (error) {
      await emit(ProfileRefused.create({ part: "apps", reason: reasonOf(error) }));
    }
  },
});

export const switchApp = defineUiHandler({
  trigger: SwitchApp,
  handler: async ({ payload }, { sendCommand, emit }) => {
    await emit(ProfileCleared.create({ part: "apps" }));
    try {
      await done(
        sendCommand(UpdateDynamicBot.create(payload)),
        "The bot's apps were not saved.",
      );
    } catch (error) {
      await emit(ProfileRefused.create({ part: "apps", reason: reasonOf(error) }));
    }
  },
});

export const loadFiles = defineUiHandler({
  trigger: LoadFiles,
  handler: async ({ payload: { bot, path } }, { query, emit }) => {
    try {
      const listed = await query(
        ListBotFiles.create(path === "" ? { bot } : { bot, path }),
      );
      await emit(FilesListed.create({ bot, path, ...listed }));
    } catch (error) {
      await emit(
        ProfileRefused.create({ part: "files", reason: reasonOf(error) }),
      );
    }
  },
});

export const makeFolder = defineUiHandler({
  trigger: MakeFolder,
  handler: async ({ payload }, { sendCommand, emit }) => {
    await emit(ProfileCleared.create({ part: "files" }));
    try {
      await done(
        sendCommand(MakeBotFolder.create(payload)),
        "The folder was not made.",
      );
    } catch (error) {
      await emit(
        ProfileRefused.create({ part: "files", reason: reasonOf(error) }),
      );
    }
  },
});

export interface ProfilePage {
  /** The plugins with tools, once listed. */
  apps?: Plugin[];
  /** Each directory listed, by `listingKey`. */
  files: Record<string, Listing>;
  refused: Partial<Record<Part, string>>;
}

export const ProfileEvent = eventUnion(
  AppsListed,
  FilesListed,
  ProfileRefused,
  ProfileCleared,
);
type ProfileEvent = z.infer<typeof ProfileEvent>;

const without = (
  refused: ProfilePage["refused"],
  part: Part,
): ProfilePage["refused"] => {
  const { [part]: _, ...rest } = refused;
  return rest;
};

export function reduceProfile(
  page: ProfilePage,
  event: ProfileEvent,
): ProfilePage {
  switch (event.type) {
    case AppsListed.name:
      return {
        ...page,
        apps: event.payload.plugins,
        refused: without(page.refused, "apps"),
      };
    case FilesListed.name:
      return {
        ...page,
        files: { ...page.files, [listingKey(event.payload)]: event.payload },
        refused: without(page.refused, "files"),
      };
    case ProfileRefused.name:
      return {
        ...page,
        refused: { ...page.refused, [event.payload.part]: event.payload.reason },
      };
    case ProfileCleared.name:
      return { ...page, refused: without(page.refused, event.payload.part) };
  }
}

export const profileCommands = {
  MessageBot,
  EditBot,
  NewBot,
  ListApps,
  SwitchApp,
  LoadFiles,
  MakeFolder,
};

export const profileHandlers = [
  messageBot,
  editBot,
  newBot,
  listApps,
  switchApp,
  loadFiles,
  makeFolder,
];

export const emptyProfile = (): ProfilePage => ({ files: {}, refused: {} });

export const profileStore = createStore({
  commands: profileCommands,
  handlers: profileHandlers,
  events: ProfileEvent,
  initial: emptyProfile(),
  reduce: (page, event) => reduceProfile(page, event as ProfileEvent),
  failed: ProfileRefused,
});

export const {
  StoreProvider: ProfileProvider,
  useStore: useProfile,
  useCommands: useProfileCommands,
} = profileStore;
