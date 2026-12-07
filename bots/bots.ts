import { defineBotTemplate } from "stelisjs/bots/claude";
import { PostToFeed } from "../commands/commands.ts";

export const claude = defineBotTemplate({
  name: "claude",
  tools: [PostToFeed.name],
  prompt: "Help the user with their requests.",
});
