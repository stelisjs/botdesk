import { randomUUID } from "node:crypto";
import { chatProjection, defineHandler } from "stelisjs";
import { SetChannelTopic } from "stelisjs/events";
import { PublishArticles } from "../commands.ts";
import { EditionPublished, STREAM } from "../events.ts";
import { articleTopic, commentsChannel } from "../schema.ts";

export default defineHandler({
  trigger: PublishArticles,
  handler: async ({ payload }, { bot, emit, getState, sendCommand }) => {
    const articles = payload.articles.map((article) => ({
      ...article,
      id: article.id ?? randomUUID(),
    }));
    const ids = articles.map(({ id }) => id);
    const twice = ids.find((id, index) => ids.indexOf(id) !== index);
    if (twice !== undefined) {
      throw new Error(
        `Two articles have the id "${twice}". Give each article its own id.`,
      );
    }
    await emit(EditionPublished.create({ articles, bot }), {
      streamId: STREAM,
    });
    // An article published again keeps its comments, and their channel is told its new text.
    // Stelis sets nothing when the text is the same.
    const { channels } = await getState(chatProjection);
    const open = new Set(channels.map(({ channelId }) => channelId));
    for (const article of articles) {
      const channelId = commentsChannel(article.id);
      if (open.has(channelId)) {
        await sendCommand(
          SetChannelTopic.create({ channelId, topic: articleTopic(article) }),
        );
      }
    }
    return { published: articles.length, ids };
  },
});
