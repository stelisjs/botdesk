import { join } from "node:path";
import { expectRejected, type Scenario } from "stelisjs/testing";
import { ListBotFiles, MakeBotFolder } from "../../commands/commands.ts";
import { botWithoutFolder, setUp, setupFolder } from "../given.ts";

const root = setupFolder();

export default {
  description: "ListBotFiles refuses a path that leaves the bot's folder",
  given: [setUp(root), botWithoutFolder("scout", "Scout")],
  when: [MakeBotFolder.create({ bot: "scout", name: "Scout" })],
} satisfies Scenario;

export async function expectAnswers() {
  await expectRejected(
    ListBotFiles,
    { bot: "scout", path: "../" },
    `../ is not inside ${join(root, "scout")}.`,
  );
  await expectRejected(
    ListBotFiles,
    { bot: "scout", path: root },
    `${root} is not inside ${join(root, "scout")}.`,
  );
}
