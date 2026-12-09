import { expectEvents, type Scenario } from "stelisjs/testing";
import { CreateCatalogue } from "../../apps/catalogue/commands.ts";
import { CatalogueCreated } from "../../apps/catalogue/events.ts";
import { companies } from "../given.ts";

export default {
  description:
    "CreateCatalogue refuses a name that is taken and lists that catalogue's fields",
  given: [companies("scout")],
  when: [
    CreateCatalogue.create({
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
    'A catalogue named "companies" already exists. Its key is id and its fields are: id (text), name (text), location (text), website (text). Save to it, or add the fields it lacks with catalogue.AddFields.',
} satisfies Scenario;

export async function expectAnswers() {
  expectEvents(CatalogueCreated, [{ name: "companies", bot: "scout" }]);
}
