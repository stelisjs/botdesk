import { chatProjection } from "stelisjs";
import { app, emit, state, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { newsPage } from "../../apps/news/projection.ts";
import { ClaudeSetUp } from "../../events/events.ts";
import { setupFolder } from "../given.ts";

export default {
  description:
    "the news app is in use from the moment Botdesk is set up, and its two bots are made then",
  when: [],
} satisfies Scenario;

export async function expectAnswers() {
  await emit(ClaudeSetUp, { folder: setupFolder() });
  await app().settled();
  const { reader, editor } = state(newsPage).bots;
  const { instances } = state(chatProjection);
  expect(instances[reader!]?.name).toBe("News Reader");
  expect(instances[editor!]?.name).toBe("News Editor");
}
