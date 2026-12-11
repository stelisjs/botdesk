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
    "adds the user's name below what the folder's CLAUDE.md already says, for a setup from before Botbook asked for a name",
  given: [setUp(root)],
  when: [NameUser.create({ name: "Dom" })],
} satisfies Scenario;

export async function expectAnswers() {
  expect(readFileSync(join(root, "CLAUDE.md"), "utf8")).toBe(
    "Write in British English.\n\n<!-- botbook:user -->\nThe user's name is Dom. Call them by it when you write to them.\n<!-- /botbook:user -->\n",
  );
}
