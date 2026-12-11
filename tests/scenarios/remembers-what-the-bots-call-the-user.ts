import type { Scenario } from "stelisjs/testing";
import { NameUser } from "../../commands/commands.ts";
import { setup } from "../../projections/setup.ts";

export default {
  description: "remembers what the bots call the user, before a folder is chosen",
  when: [NameUser.create({ name: "  Dom   K " })],
  expectProjection: [setup, { status: "new", name: "Dom K" }],
} satisfies Scenario;
