import { expect, test } from "vitest";
import {
  bots,
  play,
  steps,
  type FakeBot,
  type Scenario,
  type TestAppOptions,
} from "stelisjs/testing";

const {
  default: scenario,
  bots: fakes,
  steps: script,
  expectAnswers,
} = (await import(expect.getState().testPath!)) as {
  default: Scenario;
  bots?: Record<string, FakeBot>;
  steps?: TestAppOptions["steps"];
  expectAnswers?: () => Promise<void>;
};
test(scenario.description, async () => {
  if (fakes !== undefined) {
    bots(fakes);
  }
  if (script !== undefined) {
    steps(script);
  }
  await play(scenario);
  await expectAnswers?.();
});
