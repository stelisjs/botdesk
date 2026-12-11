import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CreateDynamicBot } from "stelisjs/events";
import { app, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import {
  github,
  library,
  playwright,
  serversIn,
  setUp,
  setupFolder,
  skill,
  skillsIn,
} from "../given.ts";

const root = setupFolder();
library(root, {
  servers: { playwright, github },
  skills: { pdf: skill("pdf", "Reads PDFs"), notes: skill("notes", "Takes notes") },
});

export default {
  description:
    "a new bot's folder gets the library's servers and skills that its form ticked, and no others",
  given: [setUp(root)],
  when: [
    CreateDynamicBot.create({
      name: "Scout",
      template: "claude",
      config: {
        model: "sonnet",
        effort: "medium",
        servers: ["playwright"],
        skills: ["pdf"],
      },
    }),
  ],
} satisfies Scenario;

export async function expectAnswers() {
  await app().settled();
  const scout = join(root, "scout");
  const { description: _, ...entry } = playwright;
  expect(serversIn(scout)).toEqual({ playwright: entry });
  expect(skillsIn(scout)).toEqual(["pdf"]);
  expect(
    readFileSync(join(scout, ".claude", "skills", "pdf", "SKILL.md"), "utf8"),
  ).toBe(skill("pdf", "Reads PDFs"));
}
