import { createStore } from "stelisjs/react";
import {
  ActivityEvent,
  emptyActivity,
  reduceActivity,
} from "../../projections/activity.ts";

export const activityStore = createStore({
  commands: {},
  handlers: [],
  events: ActivityEvent,
  initial: emptyActivity(),
  reduce: (activity, event, envelope) =>
    envelope === undefined
      ? activity
      : reduceActivity(activity, event, envelope),
  snapshot: "activity",
});

export const { StoreProvider: ActivityProvider, useStore: useActivity } =
  activityStore;
