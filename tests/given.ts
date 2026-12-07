import { DynamicBotCreated } from "stelisjs/events";

export const bot = (id: string, name: string) =>
  DynamicBotCreated.create({
    id,
    name,
    template: "claude",
    config: { model: "sonnet", effort: "low" },
  });
