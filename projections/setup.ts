import {
  eventUnion,
  projection,
  RunFailed,
  RunStarted,
  SessionTurnStarted,
} from "stelisjs/events";
import type { z } from "zod";
import { ClaudeSetUp, UserNamed } from "../events/events.ts";

export const SETUP_RUN_TAG = "claudeSetup";

export const SETUP_STOPPED = "Claude Code stopped before it finished.";

export const SetupEvent = eventUnion(
  RunStarted,
  SessionTurnStarted,
  RunFailed,
  ClaudeSetUp,
  UserNamed,
);
export type SetupEvent = z.infer<typeof SetupEvent>;

/**
 * `starting` from the moment Botbook runs the `claude` command, `running` once
 * Claude Code has started its turn, and `failed` once it stopped before
 * finishing. `name` is what the bots call the user, once the user has said.
 */
export type Setup = { name?: string } & (
  | { status: "new" }
  | {
      status: "starting" | "running" | "failed";
      folder: string;
      runId: string;
    }
  | { status: "done"; folder: string }
);

const named = ({ name }: Setup) => (name === undefined ? {} : { name });

export const newSetup = (): Setup => ({ status: "new" });

export function reduceSetup(setup: Setup, event: SetupEvent): Setup {
  switch (event.type) {
    case RunStarted.name: {
      const { runId, tags } = event.payload;
      const folder = tags[SETUP_RUN_TAG];
      return typeof folder === "string"
        ? { ...named(setup), status: "starting", folder, runId }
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
      return {
        ...named(setup),
        status: "done",
        folder: event.payload.folder,
      };
    case UserNamed.name:
      return { ...setup, name: event.payload.name };
  }
}

export const setup = projection(SetupEvent, {
  initial: newSetup,
  reduce: reduceSetup,
});
