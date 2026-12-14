import { expectEvents, type Scenario } from "stelisjs/testing";
import { CreateTable } from "../../apps/news/database/commands.ts";
import { TableCreated } from "../../apps/news/database/events.ts";
import { companies } from "../given.ts";

export default {
  description:
    "CreateTable refuses a name that is taken and lists that table's fields",
  given: [companies("scout")],
  when: [
    CreateTable.create({
      name: "companies",
      description: "Companies hiring in Zagreb.",
      key: "domain",
      fields: [
        { name: "domain", type: "text" },
        { name: "hiring", type: "boolean" },
      ],
    }),
  ],
  rejected:
    'A table named "companies" already exists. Its key is id and its fields are: id (text), name (text), location (text), website (text). Save to it, or add the fields it lacks with news.AddFields.',
} satisfies Scenario;

export async function expectAnswers() {
  expectEvents(TableCreated, [{ name: "companies", bot: "scout" }]);
}
