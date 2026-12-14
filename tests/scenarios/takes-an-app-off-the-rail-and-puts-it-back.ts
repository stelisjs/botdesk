import type { Scenario } from "stelisjs/testing";
import { HideAppFromRail, ShowAppInRail } from "../../commands/commands.ts";
import { rail } from "../../projections/rail.ts";

export default {
  description: "takes an app off the rail and puts it back, each only once",
  when: [
    HideAppFromRail.create({ app: "feed" }),
    HideAppFromRail.create({ app: "news" }),
    HideAppFromRail.create({ app: "news" }),
    ShowAppInRail.create({ app: "feed" }),
    ShowAppInRail.create({ app: "feed" }),
  ],
  expectProjection: [rail, { hidden: ["news"] }],
} satisfies Scenario;
