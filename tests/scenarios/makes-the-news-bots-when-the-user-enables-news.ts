import { chatProjection } from "stelisjs";
import { app, state, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { newsPage } from "../../apps/news/projection.ts";
import { EnableApp } from "../../commands/commands.ts";
import { setUp, setupFolder } from "../given.ts";

export default {
  description:
    "the news app is in use from the moment the user enables it, and its two bots are made then",
  given: [setUp(setupFolder())],
  when: [EnableApp.create({ app: "news" })],
} satisfies Scenario;

export async function expectAnswers() {
  await app().settled();
  const { reader, editor } = state(newsPage).bots;
  const { instances } = state(chatProjection);
  expect(instances[reader!]?.name).toBe("News Reader");
  expect(instances[editor!]?.name).toBe("News Editor");
}
