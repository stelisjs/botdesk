import {
  Columns3Icon,
  LayoutGridIcon,
  ListOrderedIcon,
  NewspaperIcon,
  type LucideIcon,
} from "lucide-react";
import type { Layout } from "../../sources.ts";

/** What the page says of each layout where the user picks one. */
export const LAYOUT_INFO: Record<
  Layout,
  { label: string; hint: string; icon: LucideIcon }
> = {
  "front-page": {
    label: "Front page",
    hint: "One lead story, three under it, then the rest.",
    icon: NewspaperIcon,
  },
  "front-page-2": {
    label: "Front page 2",
    hint: "A block for each section: a lead, stories, headlines.",
    icon: Columns3Icon,
  },
  list: {
    label: "List",
    hint: "One numbered column, most important first.",
    icon: ListOrderedIcon,
  },
  magazine: {
    label: "Magazine",
    hint: "A grid of pictures with their headlines.",
    icon: LayoutGridIcon,
  },
};
