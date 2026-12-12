import { defineBotTemplate } from "stelisjs/bots/claude";
import { z } from "zod";
import { PostToFeed } from "../commands/commands.ts";
import { setup } from "../projections/setup.ts";
import { applyChoices, readLibrary } from "./library.ts";
import { makeFolder } from "./makeFolder.ts";

/** A checklist in the bot's form, whose rows come from the config's `fieldOptions[source]`. */
const listed = (title: string, source: string) =>
  z
    .array(z.string())
    .default([])
    .meta({ title, "x-stelis-options": { source, label: title } });

export const claude = defineBotTemplate({
  name: "claude",
  model: "sonnet",
  effort: "high",
  tools: [PostToFeed.name],
  instructions: [
    "Keep what you write to the user short.",
    "A reply in a conversation each takes a few sentences.",
    "Start with the answer or the finding, and leave out how you got there.",
    "When the user asks for more, or for something long such as a report, write it at the length they ask for.",
  ].join(" "),
  prompt: "Help the user with their requests.",
  configurable: {
    servers: listed("MCP servers", "servers"),
    skills: listed("Skills", "skills"),
  },
  /** Gives each new bot a folder of its own, with what its form ticked. */
  folder: async ({ name, config }, { getState }) => {
    const done = await getState(setup);
    if (done.status !== "done") {
      return undefined;
    }
    const library = await readLibrary(done.folder);
    const folder = await makeFolder(done.folder, name);
    await applyChoices(folder, library, config);
    return folder;
  },
});
