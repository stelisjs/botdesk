import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { NameUser } from "../../commands/commands.ts";
import { setUp, setupFolder } from "../given.ts";

const root = setupFolder();
writeFileSync(join(root, "CLAUDE.md"), "Write in British English.\n");

export default {
  description:
    "adds the user's name below what the folder's CLAUDE.md already says, for a setup from before Botdesk asked for a name",
  given: [setUp(root)],
  when: [NameUser.create({ name: "Dom" })],
} satisfies Scenario;

export async function expectAnswers() {
  expect(readFileSync(join(root, "CLAUDE.md"), "utf8")).toBe(
    "Write in British English.\n\n<!-- botdesk:user -->\nThe user's name is Dom. Use it the way a colleague would: in a first greeting or now and then, not at the start of every message.\n<!-- /botdesk:user -->\n",
  );
}
