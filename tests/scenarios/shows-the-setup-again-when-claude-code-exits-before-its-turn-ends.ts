import { RunStarted } from "stelisjs/events";
import { app, expectEvents, state, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { SetUpClaude } from "../../commands/commands.ts";
import { ClaudeSetUp } from "../../events/events.ts";
import { setup, SETUP_STOPPED } from "../../projections/setup.ts";
import { folder } from "../given.ts";

export default {
  description:
    "shows the setup again when Claude Code exits before its turn ends",
  when: [SetUpClaude.create({ folder })],
  failed: SETUP_STOPPED,
  expectProjection: [setup, { status: "failed", folder }],
} satisfies Scenario;

export const steps = () => ({ exitCode: 1 });

export async function expectAnswers() {
  expectEvents(ClaudeSetUp, []);
  const started = app().log.filter((entry) => RunStarted.is(entry));
  expect(state(setup)).toEqual({
    status: "failed",
    folder,
    runId: started.at(-1)?.payload.runId,
  });
}
