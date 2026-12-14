import { definePlugin } from "stelisjs";
import { activity } from "./activity.ts";
import { Post, tools } from "./commands.ts";
import { Posted } from "./events.ts";
import post from "./handlers/post.ts";
import { feed } from "./projection.ts";

export const feedPlugin = definePlugin({
  name: "feed",
  description: "A feed of what bots post, with your comments under each post",
  events: { Posted },
  commands: { Post },
  handlers: [post],
  cacheProjections: [feed, activity],
  mcp: { tools },
});
