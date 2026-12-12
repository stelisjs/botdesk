import { definePlugin } from "stelisjs";
import { PublishArticles, tools } from "./commands.ts";
import { EditionPublished } from "./events.ts";
import publishArticles from "./handlers/publishArticles.ts";
import { frontPage } from "./projection.ts";

export const news = definePlugin({
  name: "news",
  description: "A front page of articles that bots publish",
  events: { EditionPublished },
  commands: { PublishArticles },
  handlers: [publishArticles],
  cacheProjections: [frontPage],
  mcp: { tools },
});
