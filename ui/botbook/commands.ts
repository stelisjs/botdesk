import { uiCommand } from "stelisjs/events";
import { z } from "zod";

export const OpenChat = uiCommand("OpenChat", z.object({}));

export const OpenConversation = uiCommand(
  "OpenConversation",
  z.object({ channel: z.string().min(1) }),
);
