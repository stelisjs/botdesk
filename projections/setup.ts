import {
  eventUnion,
  projection,
  RunFailed,
  RunStarted,
  SessionTurnStarted,
} from "stelisjs/events";
import type { z } from "zod";
import { ClaudeSetUp } from "../events/events.ts";

export const SETUP_RUN_TAG = "claudeSetup";

export const SETUP_STOPPED = "Claude Code stopped before it finished.";

export const SetupEvent = eventUnion(
  RunStarted,
  SessionTurnStarted,
  RunFailed,
  ClaudeSetUp,
);
export type SetupEvent = z.infer<typeof SetupEvent>;

/**
 * `starting` from the moment Botbook runs the `claude` command, `running` once
 * Claude Code has started its turn, and `failed` once it stopped before
 * finishing.
 */
export type Setup =
  | { status: "new" }
  | {
      status: "starting" | "running" | "failed";
      folder: string;
      runId: string;
    }
  | { status: "done"; folder: string };

export const newSetup = (): Setup => ({ status: "new" });

export function reduceSetup(setup: Setup, event: SetupEvent): Setup {
  switch (event.type) {
    case RunStarted.name: {
      const { runId, tags } = event.payload;
      const folder = tags[SETUP_RUN_TAG];
      return typeof folder === "string"
        ? { status: "starting", folder, runId }
        : setup;
    }
    case SessionTurnStarted.name:
      return setup.status === "starting" && setup.runId === event.payload.runId
        ? { ...setup, status: "running" }
        : setup;
    case RunFailed.name:
      return (setup.status === "starting" || setup.status === "running") &&
        setup.runId === event.payload.runId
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
