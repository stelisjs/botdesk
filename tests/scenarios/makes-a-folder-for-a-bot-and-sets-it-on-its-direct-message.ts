import { statSync } from "node:fs";
import { join } from "node:path";
import { chatProjection } from "stelisjs";
import { CreateDynamicBot, ChannelDirectorySet } from "stelisjs/events";
import { app, expectEvents, state, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { folderOf } from "../../bots/folders.ts";
import { setUp, setupFolder } from "../given.ts";

const root = setupFolder();

export default {
  description:
    "making a bot makes its folder in the setup's folder and sets it on the bot's direct message",
  given: [setUp(root)],
  when: [
    CreateDynamicBot.create({
      name: "Job Hunter",
      template: "claude",
      config: { model: "sonnet", effort: "medium" },
    }),
  ],
} satisfies Scenario;

export async function expectAnswers() {
  await app().settled();
  const chats = state(chatProjection);
  const [bot] = Object.keys(chats.instances);
  const folder = join(root, "job-hunter");
  expect(statSync(folder).isDirectory()).toBe(true);
  expect(folderOf(chats, bot!)).toBe(folder);
  expectEvents(ChannelDirectorySet, [
    { channelId: chats.direct[bot!]!, cwd: folder },
  ]);
}
