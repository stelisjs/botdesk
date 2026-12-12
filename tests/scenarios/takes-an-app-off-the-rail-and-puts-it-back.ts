import type { Scenario } from "stelisjs/testing";
import { HideAppFromRail, ShowAppInRail } from "../../commands/commands.ts";
import { rail } from "../../projections/rail.ts";

export default {
  description: "takes an app off the rail and puts it back, each only once",
  when: [
    HideAppFromRail.create({ app: "database" }),
    HideAppFromRail.create({ app: "news" }),
    HideAppFromRail.create({ app: "news" }),
    ShowAppInRail.create({ app: "database" }),
    ShowAppInRail.create({ app: "database" }),
  ],
  expectProjection: [rail, { hidden: ["news"] }],
} satisfies Scenario;
