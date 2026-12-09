import { app, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { ListCatalogues } from "../../apps/catalogue/commands.ts";
import { ask, bot, directMessage } from "../given.ts";

const refusals: string[] = [];

export default {
  description: "a bot that does not use the app is refused the app's tools",
  given: [bot("chef", "Chef"), ...directMessage("chef", "Chef")],
  when: [ask("chef", "Plan the week's meals.")],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  chef: async (session) => {
    await session.tool(ListCatalogues, {}).catch((error: Error) => {
      refusals.push(error.message);
    });
  },
};

export async function expectAnswers() {
  await app().settled();
  expect(refusals).toEqual(['Bot "Chef" has no tool "catalogue.ListCatalogues".']);
}
