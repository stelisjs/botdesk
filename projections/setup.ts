import { eventUnion, projection, RunFailed, RunStarted } from "stelisjs/events";
import type { z } from "zod";
import { ClaudeSetUp } from "../events/events.ts";

export const SETUP_RUN_TAG = "claudeSetup";

export const SETUP_STOPPED = "Claude Code stopped before it finished.";

export const SetupEvent = eventUnion(RunStarted, RunFailed, ClaudeSetUp);
export type SetupEvent = z.infer<typeof SetupEvent>;

export type Setup =
  | { status: "new" }
  | { status: "running" | "failed"; folder: string; runId: string }
  | { status: "done"; folder: string };

export const newSetup = (): Setup => ({ status: "new" });

export function reduceSetup(setup: Setup, event: SetupEvent): Setup {
  switch (event.type) {
    case RunStarted.name: {
      const { runId, tags } = event.payload;
      const folder = tags[SETUP_RUN_TAG];
      return typeof folder === "string"
        ? { status: "running", folder, runId }
        : setup;
    }
    case RunFailed.name:
      return setup.status === "running" && setup.runId === event.payload.runId
        ? { ...setup, status: "failed" }
        : setup;
    case ClaudeSetUp.name:
      return { status: "done", folder: event.payload.folder };
  }
}

export const setup = projection(SetupEvent, {
  initial: newSetup,
  reduce: reduceSetup,
});
