import { defineHandler } from "stelisjs";
import { HideAppFromRail, ShowAppInRail } from "../commands/commands.ts";
import { AppHiddenFromRail, AppShownInRail } from "../events/events.ts";
import { rail } from "../projections/rail.ts";

export const hideAppFromRail = defineHandler({
  trigger: HideAppFromRail,
  handler: async ({ payload: { app } }, { getState, emit }) => {
    if (!(await getState(rail)).hidden.includes(app)) {
      await emit(AppHiddenFromRail.create({ app }));
    }
  },
});

export const showAppInRail = defineHandler({
  trigger: ShowAppInRail,
  handler: async ({ payload: { app } }, { getState, emit }) => {
    if ((await getState(rail)).hidden.includes(app)) {
      await emit(AppShownInRail.create({ app }));
    }
  },
});
