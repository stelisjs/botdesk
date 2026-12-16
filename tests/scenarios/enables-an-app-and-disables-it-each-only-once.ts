import { expectEvents, type Scenario } from "stelisjs/testing";
import {
  DisableApp,
  EnableApp,
  HideAppFromRail,
} from "../../commands/commands.ts";
import { AppDisabled, AppEnabled } from "../../events/events.ts";
import { rail } from "../../projections/rail.ts";

export default {
  description:
    "enables an app and disables it, each only once, and an app taken off the rail stays off it when it is enabled again",
  when: [
    EnableApp.create({ app: "feed" }),
    EnableApp.create({ app: "news" }),
    EnableApp.create({ app: "news" }),
    HideAppFromRail.create({ app: "feed" }),
    DisableApp.create({ app: "feed" }),
    DisableApp.create({ app: "feed" }),
    EnableApp.create({ app: "feed" }),
  ],
  expectProjection: [rail, { enabled: ["news", "feed"], hidden: ["feed"] }],
} satisfies Scenario;

export async function expectAnswers() {
  expectEvents(AppEnabled, [{ app: "feed" }, { app: "news" }, { app: "feed" }]);
  expectEvents(AppDisabled, [{ app: "feed" }]);
}
