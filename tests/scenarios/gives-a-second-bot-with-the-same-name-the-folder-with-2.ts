import { join } from "node:path";
import { chatProjection } from "stelisjs";
import { CreateDynamicBot } from "stelisjs/events";
import { app, state, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { folderOf } from "../../bots/folders.ts";
import { setUp, setupFolder } from "../given.ts";

const root = setupFolder();

const scout = CreateDynamicBot.create({
  name: "Scout",
  template: "claude",
  config: { model: "sonnet", effort: "medium" },
});

export default {
  description: "a second bot with the same name gets the folder with -2",
  given: [setUp(root)],
  when: [scout, scout],
} satisfies Scenario;

export async function expectAnswers() {
  await app().settled();
  const chats = state(chatProjection);
  expect(chats.bots.map((bot) => folderOf(chats, bot))).toEqual([
    join(root, "scout"),
    join(root, "scout-2"),
  ]);
}
