import { chatProjection, type GetState, type SendCommand } from "stelisjs";
import { PostSystemMessage, ResetChannelSession } from "stelisjs/events";
import { about } from "./bots.ts";
import type { Source } from "./sources.ts";

/**
 * Tells one of the app's bots to work on a source, in a session of its own.
 *
 * A bot's conversation goes on in one Claude Code session, and a session that goes on keeps the
 * tools as they were when it began. So a bot told in its old session would publish with the
 * fields the tool had before an update of Botdesk, and would carry every earlier check along.
 * The session is closed first, and the message opens a new one. A bot still at work keeps its
 * session: the message waits its turn there.
 */
export async function tell(
  bot: string,
  source: Source,
  content: string,
  { getState, sendCommand }: { getState: GetState; sendCommand: SendCommand },
) {
  const { direct, running } = await getState(chatProjection);
  const channelId = direct[bot];
  if (
    channelId !== undefined &&
    !Object.values(running).includes(channelId)
  ) {
    await sendCommand(ResetChannelSession.create({ channelId }));
  }
  await sendCommand(
    PostSystemMessage.create({
      bot,
      content,
      mentions: [bot],
      data: about(source),
    }),
  );
}
