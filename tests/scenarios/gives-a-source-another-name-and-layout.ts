import { expectEvents, type Scenario } from "stelisjs/testing";
import { ChangeSource } from "../../apps/news/commands.ts";
import { SourceChanged } from "../../apps/news/events.ts";
import { newsPage } from "../../apps/news/projection.ts";
import { source } from "../given.ts";

const changed = {
  id: "example-com",
  name: "Example Daily",
  layout: "magazine" as const,
};

export default {
  description:
    "a source takes another name and layout and keeps its id and address, and a change that changes nothing is not logged",
  given: [source()],
  when: [ChangeSource.create(changed), ChangeSource.create(changed)],
  expectProjection: [
    newsPage,
    { sources: [{ ...changed, url: "https://example.com" }] },
  ],
} satisfies Scenario;

export async function expectAnswers() {
  expectEvents(SourceChanged, [changed]);
}
