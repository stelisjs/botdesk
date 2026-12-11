import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chatProjection } from "stelisjs";
import { CreateDynamicBot, UpdateDynamicBot } from "stelisjs/events";
import { app, dispatch, state, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { ApplyBotChoices } from "../../commands/commands.ts";
import {
  github,
  library,
  playwright,
  serversIn,
  setUp,
  setupFolder,
  skill,
  skillsIn,
} from "../given.ts";

const root = setupFolder();
const scout = join(root, "scout");
library(root, {
  servers: { playwright, github },
  skills: { pdf: skill("pdf", "Reads PDFs"), notes: skill("notes", "Takes notes") },
});

export default {
  description:
    "editing a bot's form rewrites the library's servers and skills in its folder, and leaves the ones added by hand",
  given: [setUp(root)],
  when: [
    CreateDynamicBot.create({
      name: "Scout",
      template: "claude",
      config: {
        model: "sonnet",
        effort: "medium",
        servers: ["playwright"],
        skills: ["pdf"],
      },
    }),
  ],
} satisfies Scenario;

export async function expectAnswers() {
  await app().settled();
  const mine = { command: "my-server" };
  const file = join(scout, ".mcp.json");
  const json = JSON.parse(readFileSync(file, "utf8"));
  writeFileSync(file, JSON.stringify({ ...json, mcpServers: { ...json.mcpServers, mine } }));

  const chats = state(chatProjection);
  const [id] = Object.keys(chats.instances);
  const instance = chats.instances[id!]!;
  const edit = (version: number, servers: string[], skills: string[]) =>
    dispatch(UpdateDynamicBot, {
      id: id!,
      name: "Scout",
      template: "claude",
      config: { model: "sonnet", effort: "medium", servers, skills },
      version,
    });
  // The form saves on every change; a ticked name the library no longer has is skipped.
  await edit(instance.version, ["playwright", "github"], ["pdf"]);
  await edit(instance.version + 1, ["github", "gone"], ["notes", "gone"]);
  await app().flushDebounced();
  // The burst of edits sends one ApplyBotChoices; wait until its handler has written the files.
  const applied = app().log.filter((entry) => ApplyBotChoices.is(entry));
  expect(applied).toHaveLength(1);
  await app().idle(applied[0]!.id);

  expect(serversIn(scout)).toEqual({ github, mine });
  expect(skillsIn(scout)).toEqual(["notes"]);
}
