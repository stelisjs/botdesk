import { state, type Scenario } from "stelisjs/testing";
import { expect } from "vitest";
import { AddSource } from "../../apps/news/commands.ts";
import { tables } from "../../apps/news/database/projection.ts";
import { FOUND } from "../../apps/news/found.ts";
import { newsPage } from "../../apps/news/projection.ts";

export default {
  description:
    "a site the user follows is a source with the id its address gives it and the name of its site, and the first source makes the table the bots keep what they find in",
  when: [
    AddSource.create({ url: "https://www.Example.com/News/", layout: "list" }),
    AddSource.create({
      url: "https://blog.example.org",
      name: "The Blog",
      layout: "magazine",
    }),
  ],
  expectProjection: [
    newsPage,
    {
      sources: [
        {
          id: "example-com-news",
          name: "example.com",
          url: "https://www.Example.com/News/",
          layout: "list",
        },
        {
          id: "blog-example-org",
          name: "The Blog",
          url: "https://blog.example.org",
          layout: "magazine",
        },
      ],
    },
  ],
} satisfies Scenario;

export async function expectAnswers() {
  expect(state(newsPage).sources[0]!.addedAt).toEqual(expect.any(String));
  expect(state(tables).tables).toEqual({ [FOUND.name]: FOUND });
}
