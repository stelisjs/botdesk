import { join } from "node:path";
import { CreateDynamicBot } from "stelisjs/events";
import { app, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import {
  library,
  playwright,
  serversIn,
  setUp,
  setupFolder,
  skill,
  skillsIn,
} from "../given.ts";

const root = setupFolder();
library(root, { servers: { playwright }, skills: { pdf: skill("pdf", "Reads PDFs") } });

export default {
  description:
    "a bot whose form ticked nothing gets no .mcp.json and no skills, whatever the library has",
  given: [setUp(root)],
  when: [
    CreateDynamicBot.create({
      name: "Scout",
      template: "claude",
      config: { model: "sonnet", effort: "medium" },
    }),
  ],
} satisfies Scenario;

export async function expectAnswers() {
  await app().settled();
  expect(serversIn(join(root, "scout"))).toBeUndefined();
  expect(skillsIn(join(root, "scout"))).toEqual([]);
}
