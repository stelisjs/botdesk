import type { BotToolResult } from "stelisjs";
import { ChannelSystemMessagePosted } from "stelisjs/events";
import { app, type FakeBot, type Scenario } from "stelisjs/testing";
import { expect, vi } from "vitest";
import { Query, SaveEntries } from "../../apps/database/commands.ts";
import { EntrySaved } from "../../apps/database/events.ts";
import { ask, companies, databaseBot, directMessage } from "../given.ts";

const message = "Add the jobs at each new company to the jobs table.";
const line = /database\.EntrySaved \(table: companies\) happened since (.+)\.$/;

const listed: BotToolResult[] = [];
const read: BotToolResult[] = [];
let turns = 0;

const told = () =>
  app()
    .log.filter((entry) => ChannelSystemMessagePosted.is(entry))
    .map(({ payload }) => payload);

export default {
  description:
    "a bot sets a trigger on a table's saved entries, and once another bot has saved some its turn starts with a time it reads them from",
  given: [
    databaseBot("scout", "Scout"),
    databaseBot("hunter", "Hunter"),
    ...directMessage("scout", "Scout"),
    ...directMessage("hunter", "Hunter"),
    companies("scout"),
    EntrySaved.create({
      table: "companies",
      key: "initech",
      fields: { id: "initech" },
      bot: "scout",
    }),
  ],
  when: [ask("hunter", "Keep the jobs in step with the companies.")],
} satisfies Scenario;

export const bots: Record<string, FakeBot> = {
  hunter: async (session) => {
    turns += 1;
    if (turns === 1) {
      listed.push(await session.trigger("listTriggers"));
      await session.trigger("setTrigger", {
        name: "companies",
        on: { event: EntrySaved.name, where: { table: "companies" } },
        message,
      });
      return;
    }
    const since = line.exec(session.messages.at(-1)!.content)![1]!;
    read.push(
      await session.tool(Query, {
        sql: `select id from companies where saved_at >= '${since}' order by id`,
      }),
    );
  },
  scout: async (session) => {
    await session.tool(SaveEntries, {
      table: "companies",
      entries: [{ id: "acme", name: "Acme" }],
    });
    await session.tool(SaveEntries, {
      table: "companies",
      entries: [{ id: "globex", name: "Globex" }],
    });
  },
};

export async function expectAnswers() {
  await app().settled();
  expect(listed[0]).toMatchObject({
    result: {
      events: [
        {
          event: EntrySaved.name,
          description: expect.stringContaining("saved_at >="),
        },
      ],
    },
  });

  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: ["setTimeout", "clearTimeout", "Date"],
  });
  try {
    await app().send(ask("scout", "Research the companies behind the ads."));
    await app().settled();
    expect(told()).toEqual([]);

    await vi.advanceTimersByTimeAsync(31_000);
    await app().settled();
  } finally {
    vi.useRealTimers();
  }

  expect(told()).toMatchObject([
    {
      channelId: "hunter-dm",
      content: expect.stringMatching(line),
      mentions: ["hunter"],
    },
  ]);
  expect(told()[0]!.content.startsWith(`${message}\n\n`)).toBe(true);
  // The entry saved before the trigger was set is older than the message's time.
  expect(read).toEqual([
    { result: { rows: [{ id: "acme" }, { id: "globex" }], truncated: false } },
  ]);
}
