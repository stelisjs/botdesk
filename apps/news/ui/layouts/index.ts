import type { ComponentType } from "react";
import type { Article } from "../../schema.ts";
import type { Layout } from "../../sources.ts";
import { FrontPage } from "./FrontPage.tsx";
import { FrontPage2 } from "./FrontPage2.tsx";
import { List } from "./List.tsx";
import { Magazine } from "./Magazine.tsx";

/** What draws a source's articles, in the order the page shows them, for each layout. */
export const LAYOUTS: Record<Layout, ComponentType<{ articles: Article[] }>> = {
  "front-page": FrontPage,
  "front-page-2": FrontPage2,
  list: List,
  magazine: Magazine,
};
