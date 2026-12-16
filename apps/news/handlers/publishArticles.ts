import { chatProjection, defineHandler } from "stelisjs";
import { SetChannelTopic } from "stelisjs/events";
import { PublishArticles } from "../commands.ts";
import { EditionPublished, STREAM } from "../events.ts";
import { articleId } from "../articleId.ts";
import { newsPage } from "../projection.ts";
import { articleTopic, commentsChannel } from "../schema.ts";

export default defineHandler({
  trigger: PublishArticles,
  handler: async ({ payload }, { bot, emit, getState, sendCommand }) => {
    const { source } = payload;
    const { sources } = await getState(newsPage);
    if (!sources.some(({ id }) => id === source)) {
      throw new Error(
        sources.length === 0
          ? `There is no source "${source}". The user follows no site yet.`
          : `There is no source "${source}". The sources are: ${sources.map(({ id }) => id).join(", ")}.`,
      );
    }
    const links = payload.articles.map(({ link }) => link);
    const twice = links.find((link, index) => links.indexOf(link) !== index);
    if (twice !== undefined) {
      throw new Error(
        `Two articles have the link "${twice}". Send each article once.`,
      );
    }
    const articles = payload.articles.map((article) => ({
      ...article,
      id: articleId(article.link),
    }));
    await emit(EditionPublished.create({ source, articles, bot }), {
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
    return { published: articles.length };
  },
});
