import { defineBotTemplate } from "stelisjs/bots/claude";
import { PostToFeed } from "../commands/commands.ts";

export const claude = defineBotTemplate({
  name: "claude",
  model: "sonnet",
  effort: "high",
  tools: [PostToFeed.name],
  prompt: "Help the user with their requests.",
});
