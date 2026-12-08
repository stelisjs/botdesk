import type { Scenario } from "stelisjs/testing";
import { SetUpClaude } from "../../commands/commands.ts";
import { setup } from "../../projections/setup.ts";
import { file } from "../given.ts";

export default {
  description: "refuses to set up Claude in a path that is not a folder",
  when: [SetUpClaude.create({ folder: file })],
  rejected: `There is no folder at ${file}.`,
  expectProjection: [setup, { status: "new" }],
} satisfies Scenario;
