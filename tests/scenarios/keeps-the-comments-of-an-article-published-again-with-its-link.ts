import { ChannelOpened, ChannelTopicSet } from "stelisjs/events";
import { expectEvents, type Scenario } from "stelisjs/testing";
import { articleId } from "../../apps/news/articleId.ts";
import { PublishArticles } from "../../apps/news/commands.ts";
import { EditionPublished } from "../../apps/news/events.ts";
import { source } from "../given.ts";

const bridge = {
  title: "Harbour bridge reopens",
  description: "The first tram crossed at six this morning.",
  picture: "https://example.com/bridge.jpg",
  link: "https://example.com/bridge",
  priority: 1,
};

const museum = {
  title: "Museum extends its opening hours",
  description: "Doors now stay open until nine on Thursdays.",
  picture: "https://example.com/museum.jpg",
  link: "https://example.com/museum",
  priority: 2,
};

const topicOf = ({ title, description }: typeof bridge) =>
  `The user's comments on an article of the News page.\n\n${title}\n\n${description}`;

const named = (article: typeof bridge) => ({
  ...article,
  id: articleId(article.link),
});

const comments = (article: typeof bridge) =>
  ChannelOpened.create({
    channelId: `news-${articleId(article.link)}`,
    name: article.title,
    bots: [],
    public: true,
    topic: topicOf(article),
  });

const reopened = {
  ...bridge,
  title: "Harbour bridge reopens to trams",
  description: "The first tram crossed at six. The footpath opens on Monday.",
};

export default {
  description:
    "an article published again with the link it had keeps its comments, and their channel is told its new text; the channels of unchanged articles and of articles nobody commented on are left alone",
  given: [
    source(),
    EditionPublished.create({
      source: "example-com",
      articles: [named(bridge), named(museum)],
    }),
    comments(bridge),
    comments(museum),
  ],
  when: [
    PublishArticles.create({
      source: "example-com",
      articles: [
        reopened,
        museum,
        {
          title: "Night buses return",
          description: "Hourly from midnight.",
          picture: "https://example.com/buses.jpg",
          link: "https://example.com/buses",
          priority: 3,
        },
      ],
    }),
  ],
} satisfies Scenario;

export async function expectAnswers() {
  expectEvents(ChannelTopicSet, [
    {
      channelId: `news-${articleId(bridge.link)}`,
      topic: topicOf(reopened),
    },
  ]);
}
