import { app, expectEvents, type FakeBot, type Scenario } from "stelisjs/testing";
import { ChannelSessionReset } from "stelisjs/events";
import { expect } from "vitest";
import { CheckSource } from "../../apps/news/commands.ts";
import { madeBot, source } from "../given.ts";

const told: string[][] = [];

export default {
  description:
    "each check of a source opens a new session for the reader, so the reader works with the tools as they are now and not as an older session knew them",
  given: [...madeBot("reader", "reader", "News Reader"), source()],
  when: [],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  reader: (session) => {
    told.push(session.messages.map(({ content }) => content));
  },
};

export async function expectAnswers() {
  await app().send(CheckSource.create({ id: "example-com" }));
  await app().settled();
  // The reader has no session yet, so there is none to close.
  expectEvents(ChannelSessionReset, []);

  await app().send(CheckSource.create({ id: "example-com" }));
  await app().settled();
  expectEvents(ChannelSessionReset, [{ channelId: "reader-dm" }]);
  expect(told).toHaveLength(2);
  expect(told[1]).toEqual([
    "Check the source example.com (id `example-com`, https://example.com) now, as `news.ListSources` says.",
  ]);
}
