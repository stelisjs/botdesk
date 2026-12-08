import { stat } from "node:fs/promises";
import { isAbsolute } from "node:path";
import { defineHandler } from "stelisjs";
import { RunAgentSession } from "stelisjs/events";
import { SetUpClaude } from "../commands/commands.ts";
import { ClaudeSetUp } from "../events/events.ts";
import { SETUP_RUN_TAG, SETUP_STOPPED } from "../projections/setup.ts";

export const SETUP_FILE = "botbook-setup.md";

const isFolder = (path: string) =>
  stat(path).then(
    (stats) => stats.isDirectory(),
    () => false,
  );

export default defineHandler({
  trigger: SetUpClaude,
  handler: async ({ payload: { folder } }, { sendCommand, emit }) => {
    if (!isAbsolute(folder)) {
      throw new Error("Write the folder's full path, starting with /.");
    }
    if (!(await isFolder(folder))) {
      throw new Error(`There is no folder at ${folder}.`);
    }
    const { result } = await sendCommand(
      RunAgentSession.create({
        agent: "claude",
        cwd: folder,
        prompt: `Write a file named ${SETUP_FILE} in this folder with one line saying that Botbook is set up. Then stop.`,
        model: "haiku",
        effort: "low",
        permissionMode: "dontAsk",
        keepAlive: false,
        tags: { [SETUP_RUN_TAG]: folder },
      }),
    );
    if (result?.entry === undefined) {
      throw new Error(SETUP_STOPPED);
    }
    await emit(ClaudeSetUp.create({ folder }));
  },
});
