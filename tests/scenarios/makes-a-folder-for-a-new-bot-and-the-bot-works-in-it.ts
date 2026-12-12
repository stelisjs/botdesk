import { statSync } from "node:fs";
import { join } from "node:path";
import { chatProjection } from "stelisjs";
import { BotCreated, CreateBot } from "stelisjs/events";
import { app, state, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { folderOf } from "../../bots/folders.ts";
import { setUp, setupFolder } from "../given.ts";

const root = setupFolder();

export default {
  description:
    "making a bot makes its folder in the setup's folder, and the bot works in it",
  given: [setUp(root)],
  when: [
    CreateBot.create({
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
  expect(
    app()
      .log.filter((entry) => BotCreated.is(entry))
      .map(({ payload }) => payload.folder),
  ).toEqual([folder]);
}
