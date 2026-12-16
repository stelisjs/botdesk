import {
  app,
  expectEvents,
  type Scenario,
  type TestStep,
} from "stelisjs/testing";
import { expect } from "vitest";
import { SetUpClaude } from "../../commands/commands.ts";
import { ClaudeSetUp } from "../../events/events.ts";
import { setup } from "../../projections/setup.ts";
import { sessions, setupFolder } from "../given.ts";

// A folder of its own: once Claude is set up, the news app makes its bots' folders in it.
const folder = setupFolder();

export default {
  description: "sets up Claude once its session in the folder ends its turn",
  when: [SetUpClaude.create({ folder })],
  expectProjection: [setup, { status: "done", folder }],
} satisfies Scenario;

export async function steps({ runId }: TestStep) {
  await app().endTurn(runId, "Wrote botdesk-setup.md.");
  return await new Promise<never>(() => {});
}

export async function expectAnswers() {
  expectEvents(ClaudeSetUp, [{ folder }]);
  expect(sessions()).toEqual([
    expect.objectContaining({
      agent: "claude",
      cwd: folder,
      prompt: expect.stringContaining("botdesk-setup.md"),
      model: "haiku",
      keepAlive: false,
    }),
  ]);
}
