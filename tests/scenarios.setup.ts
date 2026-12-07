import { expect, test } from "vitest";
import { bots, play, type FakeBot, type Scenario } from "stelisjs/testing";

const {
  default: scenario,
  bots: fakes,
  expectAnswers,
} = (await import(expect.getState().testPath!)) as {
  default: Scenario;
  bots?: Record<string, FakeBot>;
  expectAnswers?: () => Promise<void>;
};
test(scenario.description, async () => {
  if (fakes !== undefined) {
    bots(fakes);
  }
  await play(scenario);
  await expectAnswers?.();
});
