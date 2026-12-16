import { chatProjection } from "stelisjs";
import { state, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { MakeBots } from "../../apps/news/commands.ts";
import { newsPage } from "../../apps/news/projection.ts";

export default {
  description:
    "before Botdesk is set up there is no folder for a bot, and the news app makes none",
  when: [MakeBots.create({})],
  expectProjection: [newsPage, { bots: {} }],
} satisfies Scenario;

export async function expectAnswers() {
  expect(state(chatProjection).instances).toEqual({});
}
