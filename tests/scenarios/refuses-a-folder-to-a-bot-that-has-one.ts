import type { Scenario } from "stelisjs/testing";
import { MakeBotFolder } from "../../commands/commands.ts";
import { bot, folder, setUp, setupFolder } from "../given.ts";

export default {
  description: "MakeBotFolder refuses a bot that has a folder",
  given: [setUp(setupFolder()), bot("scout", "Scout")],
  when: [MakeBotFolder.create({ bot: "scout", name: "Scout" })],
  rejected: `Scout already works in ${folder}.`,
} satisfies Scenario;
