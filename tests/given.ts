import { DynamicBotCreated, RunAgentSession } from "stelisjs/events";
import { app } from "stelisjs/testing";

export const bot = (id: string, name: string) =>
  DynamicBotCreated.create({
    id,
    name,
    template: "claude",
    config: { model: "sonnet", effort: "low" },
  });

export const folder = import.meta.dirname;

export const file = import.meta.filename;

export const sessions = () =>
  app().log.flatMap((entry) =>
    RunAgentSession.is(entry) ? [entry.payload] : [],
  );
