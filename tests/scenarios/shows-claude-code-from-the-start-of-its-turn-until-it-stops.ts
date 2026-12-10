import { SessionTurnStarted } from "stelisjs/events";
import { app, state, type Scenario, type TestStep } from "stelisjs/testing";
import { expect } from "vitest";
import { SetUpClaude } from "../../commands/commands.ts";
import { setup, SETUP_STOPPED } from "../../projections/setup.ts";
import { folder } from "../given.ts";

export default {
  description:
    "shows Claude Code from the start of its turn until it stops",
  when: [SetUpClaude.create({ folder })],
  failed: SETUP_STOPPED,
  expectProjection: [setup, { status: "failed", folder }],
} satisfies Scenario;

export async function steps({ runId }: TestStep) {
  expect(state(setup)).toEqual({ status: "starting", folder, runId });
  await app().emit(SessionTurnStarted.create({ runId, sessionId: runId }));
  expect(state(setup)).toEqual({ status: "running", folder, runId });
  return { exitCode: 1 };
}
