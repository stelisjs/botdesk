import { ReadPluginOptions } from "stelisjs/events";
import { dispatch, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { github, library, playwright, setUp, setupFolder, skill } from "../given.ts";

const root = setupFolder();
library(root, {
  servers: { playwright, github },
  skills: { pdf: skill("pdf", "Reads PDFs") },
});

export default {
  description:
    "the bot form's MCP servers and Skills list what the library of the setup's folder has",
  given: [setUp(root)],
  when: [],
} satisfies Scenario;

export async function expectAnswers() {
  expect(await dispatch(ReadPluginOptions, { source: "servers" })).toEqual({
    options: [
      { value: "github", label: "github" },
      { value: "playwright", label: "playwright", description: "Drives a browser" },
    ],
  });
  expect(await dispatch(ReadPluginOptions, { source: "skills" })).toEqual({
    options: [{ value: "pdf", label: "pdf", description: "Reads PDFs" }],
  });
}
