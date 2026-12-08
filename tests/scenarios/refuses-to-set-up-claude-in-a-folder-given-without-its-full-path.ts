import type { Scenario } from "stelisjs/testing";
import { SetUpClaude } from "../../commands/commands.ts";
import { setup } from "../../projections/setup.ts";

export default {
  description:
    "refuses to set up Claude in a folder given without its full path",
  when: [SetUpClaude.create({ folder: "bots" })],
  rejected: "Write the folder's full path, starting with /.",
  expectProjection: [setup, { status: "new" }],
} satisfies Scenario;
