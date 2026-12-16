import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { NameUser } from "../../commands/commands.ts";
import { setup } from "../../projections/setup.ts";
import { named, setUp, setupFolder } from "../given.ts";

const root = setupFolder();
const note = (name: string) =>
  `<!-- botdesk:user -->\nThe user's name is ${name}. Use it the way a colleague would: in a first greeting or now and then, not at the start of every message.\n<!-- /botdesk:user -->`;
writeFileSync(
  join(root, "CLAUDE.md"),
  `# Notes\n\nWrite in British English.\n\n${note("Dom")}\n\nKeep posts short.\n`,
);

export default {
  description:
    "replaces the user's name in the folder's CLAUDE.md and keeps what else is written there",
  given: [named("Dom"), setUp(root)],
  when: [NameUser.create({ name: "Domagoj" })],
  expectProjection: [setup, { status: "done", folder: root, name: "Domagoj" }],
} satisfies Scenario;

export async function expectAnswers() {
  expect(readFileSync(join(root, "CLAUDE.md"), "utf8")).toBe(
    `# Notes\n\nWrite in British English.\n\n${note("Domagoj")}\n\nKeep posts short.\n`,
  );
}
