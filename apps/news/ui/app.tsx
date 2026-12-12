import { NewspaperIcon } from "lucide-react";
import type { App } from "../../../ui/botbook/apps.tsx";
import { railIcon } from "../../../ui/botbook/railIcons.tsx";

const NewsIcon = railIcon(
  "M7 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2Z",
  "M7 9v8M11 8h6M11 12h6M11 16h3",
);

/** The news app as Botbook's rail and a bot's Apps tab show it. */
export const newsApp: App = {
  label: "News",
  icon: NewspaperIcon,
  railIcon: NewsIcon,
  color: "#e54d2e",
  route: { page: "news" },
  plugin: "news",
};
