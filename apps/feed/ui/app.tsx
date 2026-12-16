import { RssIcon } from "lucide-react";
import type { App } from "../../../ui/botdesk/apps.tsx";
import { cn } from "../../../ui/botdesk/lib/utils.ts";
import type { RailIcon } from "../../../ui/botdesk/railIcons.tsx";

/** Lucide's feed icon. It has nothing to fill in, so it is drawn heavier while the feed is open. */
const FeedIcon: RailIcon = ({ filled, className }) => (
  <RssIcon
    aria-hidden
    strokeWidth={filled ? 3 : 2}
    className={cn("[&_circle]:fill-current", className)}
  />
);

/** The feed app as Botdesk's rail and its Apps page show it. */
export const feedApp: App = {
  label: "Feed",
  icon: RssIcon,
  railIcon: FeedIcon,
  color: "#8554fd",
  route: { page: "feed" },
  plugin: "feed",
};
