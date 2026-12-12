import { ChannelOpened, ChannelTopicSet } from "stelisjs/events";
import { expectEvents, type Scenario } from "stelisjs/testing";
import { PublishArticles } from "../../apps/news/commands.ts";
import { EditionPublished } from "../../apps/news/events.ts";

const bridge = {
  id: "bridge",
  title: "Harbour bridge reopens",
  description: "The first tram crossed at six this morning.",
  picture: "https://example.com/bridge.jpg",
  link: "https://example.com/bridge",
  priority: 1,
};

const museum = {
  id: "museum",
  title: "Museum extends its opening hours",
  description: "Doors now stay open until nine on Thursdays.",
  picture: "https://example.com/museum.jpg",
  link: "https://example.com/museum",
  priority: 2,
};

const topicOf = ({ title, description }: typeof bridge) =>
  `The user's comments on an article of the News page.\n\n${title}\n\n${description}`;

const comments = (article: typeof bridge) =>
  ChannelOpened.create({
    channelId: `news-${article.id}`,
    name: article.title,
    bots: [],
    public: true,
    topic: topicOf(article),
  });

const reopened = {
  ...bridge,
  description: "The first tram crossed at six. The footpath opens on Monday.",
};

export default {
  description:
    "an article published again with a new text tells its comments' channel, and the channels of unchanged articles and of articles nobody commented on are left alone",
  given: [
    EditionPublished.create({ articles: [bridge, museum] }),
    comments(bridge),
    comments(museum),
  ],
  when: [
    PublishArticles.create({
      articles: [
        reopened,
        museum,
        {
          id: "buses",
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
    { channelId: "news-bridge", topic: topicOf(reopened) },
  ]);
}
