import { defineHandler } from "stelisjs";
import {
  DisableApp,
  EnableApp,
  HideAppFromRail,
  ShowAppInRail,
} from "../commands/commands.ts";
import {
  AppDisabled,
  AppEnabled,
  AppHiddenFromRail,
  AppShownInRail,
} from "../events/events.ts";
import { rail } from "../projections/rail.ts";

export const enableApp = defineHandler({
  trigger: EnableApp,
  handler: async ({ payload: { app } }, { getState, emit }) => {
    if (!(await getState(rail)).enabled.includes(app)) {
      await emit(AppEnabled.create({ app }));
    }
  },
});

export const disableApp = defineHandler({
  trigger: DisableApp,
  handler: async ({ payload: { app } }, { getState, emit }) => {
    if ((await getState(rail)).enabled.includes(app)) {
      await emit(AppDisabled.create({ app }));
    }
  },
});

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
