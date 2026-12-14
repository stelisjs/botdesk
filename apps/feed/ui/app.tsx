import { HouseIcon } from "lucide-react";
import type { App } from "../../../ui/botbook/apps.tsx";
import { railIcon } from "../../../ui/botbook/railIcons.tsx";

const FeedIcon = railIcon(
  "M3 10.2V19a2 2 0 0 0 2 2h4v-4.5a3 3 0 0 1 6 0V21h4a2 2 0 0 0 2-2v-8.8a2 2 0 0 0-.7-1.52l-7-6a2 2 0 0 0-2.6 0l-7 6A2 2 0 0 0 3 10.2Z",
);

/** The feed app as Botbook's rail and its Apps page show it. */
export const feedApp: App = {
  label: "Feed",
  icon: HouseIcon,
  railIcon: FeedIcon,
  color: "#8554fd",
  route: { page: "feed" },
  plugin: "feed",
};
