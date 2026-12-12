import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { dispatch, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { ListBotFiles, MakeBotFolder } from "../../commands/commands.ts";
import { botWithoutFolder, setUp, setupFolder } from "../given.ts";

const root = setupFolder();
const scout = join(root, "scout");

export default {
  description:
    "ListBotFiles lists a folder's entries, folders first, without the names that start with .",
  given: [setUp(root), botWithoutFolder("scout", "Scout")],
  when: [MakeBotFolder.create({ bot: "scout", name: "Scout" })],
} satisfies Scenario;

const file = (name: string, size: number) => ({
  name,
  folder: false,
  size,
  modified: expect.any(String),
});

const directory = (name: string) => ({
  name,
  folder: true,
  size: expect.any(Number),
  modified: expect.any(String),
});

export async function expectAnswers() {
  writeFileSync(join(scout, "report.md"), "# Report\n");
  writeFileSync(join(scout, "notes.txt"), "a");
  writeFileSync(join(scout, ".env"), "SECRET=1");
  mkdirSync(join(scout, "sources"));
  mkdirSync(join(scout, ".cache"));
  writeFileSync(join(scout, "sources", "acme.html"), "<p>Acme</p>");

  expect(await dispatch(ListBotFiles, { bot: "scout" })).toEqual({
    folder: scout,
    entries: [directory("sources"), file("notes.txt", 1), file("report.md", 9)],
  });
  expect(
    await dispatch(ListBotFiles, { bot: "scout", path: "sources" }),
  ).toEqual({ folder: scout, entries: [file("acme.html", 11)] });
}
