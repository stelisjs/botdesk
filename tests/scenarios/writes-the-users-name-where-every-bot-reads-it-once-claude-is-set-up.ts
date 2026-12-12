import { readFileSync } from "node:fs";
import { join } from "node:path";
import { app, type Scenario, type TestStep } from "stelisjs/testing";
import { expect } from "vitest";
import { SetUpClaude } from "../../commands/commands.ts";
import { setup } from "../../projections/setup.ts";
import { named, setupFolder } from "../given.ts";

const root = setupFolder();

export default {
  description:
    "writes the user's name in the CLAUDE.md of Botbook's folder once Claude is set up there",
  given: [named("Dom")],
  when: [SetUpClaude.create({ folder: root })],
  expectProjection: [setup, { status: "done", folder: root, name: "Dom" }],
} satisfies Scenario;

export async function steps({ runId }: TestStep) {
  await app().endTurn(runId, "Wrote botbook-setup.md.");
  return await new Promise<never>(() => {});
}

export async function expectAnswers() {
  expect(readFileSync(join(root, "CLAUDE.md"), "utf8")).toBe(
    "<!-- botbook:user -->\nThe user's name is Dom. Use it the way a colleague would: in a first greeting or now and then, not at the start of every message.\n<!-- /botbook:user -->\n",
  );
}
