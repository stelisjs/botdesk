import { z } from "zod";

/** The most pictures one post's gallery holds. */
export const MAX_SLIDES = 10;

const webAddress = (missing: string, wrong: string) =>
  z.url({
    protocol: /^https?$/,
    error: ({ input }) => (input === undefined ? missing : wrong),
  });

export const Slide = z.object({
  picture: webAddress(
    "A slide needs a picture. Give the http or https address of one.",
    "A picture is an http or https address.",
  ).describe("The web address of the picture, which fills the slide."),
  title: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .describe("What the slide shows, in a few words, such as a headline."),
  description: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .optional()
    .describe("A sentence or two of plain text under the title."),
  link: webAddress(
    "A link is an http or https address.",
    "A link is an http or https address.",
  )
    .optional()
    .describe(
      "The web address the title opens, such as the article the picture comes from.",
    ),
});
export type Slide = z.infer<typeof Slide>;

/** The gallery as a Markdown list, for text that says what the pictures were. */
export const galleryAsList = (gallery: readonly Slide[]) =>
  gallery
    .map(({ title, description, link }) => {
      const name = link === undefined ? `**${title}**` : `**[${title}](${link})**`;
      return description === undefined ? `- ${name}` : `- ${name}: ${description}`;
    })
    .join("\n");
