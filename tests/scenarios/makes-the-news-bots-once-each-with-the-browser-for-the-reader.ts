import { join } from "node:path";
import { chatProjection } from "stelisjs";
import { app, expectEvents, state, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { readLibrary } from "../../bots/library.ts";
import { BOTS, BROWSER_SERVER } from "../../apps/news/bots.ts";
import { MakeBots } from "../../apps/news/commands.ts";
import { BotMade } from "../../apps/news/events.ts";
import { newsPage } from "../../apps/news/projection.ts";
import { github, library, serversIn, setUp, setupFolder } from "../given.ts";

const root = setupFolder();
library(root, { servers: { github } });

export default {
  description:
    "the news app makes its reader and its editor once, each with the News app, and the reader with the browser, which the library gets when it has none",
  given: [setUp(root)],
  when: [MakeBots.create({}), MakeBots.create({})],
} satisfies Scenario;

export async function expectAnswers() {
  await app().settled();
  const { reader, editor } = state(newsPage).bots;
  expectEvents(BotMade, [
    { role: "reader", bot: reader },
    { role: "editor", bot: editor },
  ]);
  const { instances } = state(chatProjection);
  expect(Object.keys(instances).sort()).toEqual([reader, editor].sort());
  expect(instances[reader!]).toMatchObject({
    name: "News Reader",
    prompt: BOTS.reader.prompt,
    plugins: ["news"],
    config: { servers: ["playwright"] },
    folder: join(root, "news-reader"),
  });
  expect(instances[editor!]).toMatchObject({
    name: "News Editor",
    prompt: BOTS.editor.prompt,
    plugins: ["news"],
    config: { servers: [] },
    folder: join(root, "news-editor"),
  });
  // The library keeps what it had and gains the browser, which only the reader's folder gets.
  expect((await readLibrary(root)).servers).toEqual({
    github,
    playwright: BROWSER_SERVER,
  });
  const { description: _, ...entry } = BROWSER_SERVER;
  expect(serversIn(join(root, "news-reader"))).toEqual({ playwright: entry });
  expect(serversIn(join(root, "news-editor"))).toBeUndefined();
}
