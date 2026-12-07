import { uiCommand } from "stelisjs/events";
import { z } from "zod";

export const OpenChat = uiCommand("OpenChat", z.object({}));

export const OpenThread = uiCommand(
  "OpenThread",
  z.object({ channel: z.string().min(1), thread: z.string().min(1) }),
);

export const OpenDirectMessage = uiCommand(
  "OpenDirectMessage",
  z.object({ channel: z.string().min(1) }),
);
