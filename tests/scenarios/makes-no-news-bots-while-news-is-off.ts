import { chatProjection } from "stelisjs";
import { app, dispatch, emit, state, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { newsPage } from "../../apps/news/projection.ts";
import { EnableApp } from "../../commands/commands.ts";
import { ClaudeSetUp } from "../../events/events.ts";
import { rail } from "../../projections/rail.ts";
import { setupFolder } from "../given.ts";

export default {
  description:
    "setting Botdesk up enables no app, and the news app makes no bots while it is off, also when another app is enabled",
  when: [],
} satisfies Scenario;

export async function expectAnswers() {
  await emit(ClaudeSetUp, { folder: setupFolder() });
  await app().settled();
  expect(state(rail)).toEqual({ enabled: [], hidden: [] });

  await dispatch(EnableApp, { app: "feed" });
  await app().settled();
  expect(state(rail).enabled).toEqual(["feed"]);
  expect(state(newsPage).bots).toEqual({});
  expect(state(chatProjection).instances).toEqual({});
}
