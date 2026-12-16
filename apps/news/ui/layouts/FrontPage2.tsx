import { useId } from "react";
import type { Article } from "../../schema.ts";
import { cn } from "../../../../ui/botdesk/lib/utils.ts";
import { ArticleBox, Footer, Headline, Picture, SUMMARY } from "../Article.tsx";
import { Band } from "./parts.tsx";

/** What the articles that name no section stand under. */
export const NO_SECTION = "News";

/** How many articles of a section are rows under its second story. */
const ROWS = 3;

/** How many articles of a section are in the column without pictures. */
const BRIEFS = 5;

/**
 * The articles by their section, each section in the place of its first article. Sections that
 * differ only in their capitals are one, under the name the first article gives it.
 */
export function sectionsOf(articles: readonly Article[]): [string, Article[]][] {
  const sections = new Map<string, [string, Article[]]>();
  for (const article of articles) {
    const name = article.section ?? NO_SECTION;
    const key = name.toLowerCase();
    const section = sections.get(key) ?? [name, []];
    section[1].push(article);
    sections.set(key, section);
  }
  return [...sections.values()];
}

/** A thin line between two columns where they stand side by side, and over the second where not. */
const COLUMN =
  "border-t border-(--news-rule) pt-6 @2xl:border-t-0 @2xl:border-l @2xl:pt-0 @2xl:pl-6";

/** The small words over a group of a section's articles. */
const LABEL =
  "font-mono text-xs font-medium tracking-[0.08em] text-(--news-muted) uppercase";

/**
 * A section's first article: its picture over a large headline and the summary. Alone in its
 * section it has the page's width, and the picture stands beside the text.
 */
function Lead({
  article,
  first,
  alone,
}: {
  article: Article;
  first: boolean;
  alone: boolean;
}) {
  return (
    <ArticleBox
      article={article}
      className={cn(
        "grid content-start gap-x-8 gap-y-4",
        alone && "@3xl:grid-cols-[7fr_5fr]",
      )}
    >
      <Picture article={article} lead={first} className="aspect-[3/2]" />
      <div className={cn("flex flex-col gap-2.5", alone && "self-center")}>
        <Headline
          article={article}
          as="h3"
          className="text-[clamp(1.5rem,1rem+1.8cqi,2.25rem)] leading-[1.1]"
        />
        <p className={cn(SUMMARY, "leading-[1.5]")}>{article.description}</p>
        <Footer article={article} />
      </div>
    </ArticleBox>
  );
}

/** A section's second article, at the top of the middle column: its picture over the headline. */
function Second({ article }: { article: Article }) {
  return (
    <ArticleBox article={article} className="flex flex-col gap-3">
      <Picture article={article} className="aspect-video" />
      <div className="flex flex-col gap-1.5">
        <Headline
          article={article}
          as="h3"
          className="text-[1.375rem] leading-[1.15]"
        />
        <p className={cn(SUMMARY, "line-clamp-3 text-[0.9375rem] leading-[1.45]")}>
          {article.description}
        </p>
        <Footer article={article} />
      </div>
    </ArticleBox>
  );
}

/** An article under the second: a small picture with the headline beside it. */
function Row({ article }: { article: Article }) {
  return (
    <ArticleBox
      article={article}
      // Room on the right for the button of the article's menu.
      className="flex items-start gap-3 border-t border-(--news-rule) py-4 pr-8"
    >
      <Picture article={article} className="aspect-[3/2] w-24 shrink-0" />
      <div className="flex min-w-0 flex-col">
        <Headline
          article={article}
          as="h3"
          // A narrow column: lines as long as they can be, not evened out.
          className="text-base leading-[1.22] text-pretty"
        />
        <Footer article={article} />
      </div>
    </ArticleBox>
  );
}

/** An article of the column without pictures: its headline alone. */
function Brief({ article }: { article: Article }) {
  return (
    <ArticleBox
      article={article}
      className="flex flex-col border-t border-(--news-rule) pt-3 pr-9 pb-1"
    >
      <Headline
        article={article}
        as="h3"
        className="text-base leading-[1.28] font-medium text-pretty"
      />
      <Footer article={article} />
    </ArticleBox>
  );
}

/** An article of the row that closes a section: its picture over the headline. */
function Card({ article }: { article: Article }) {
  return (
    <ArticleBox article={article} className="flex flex-col gap-3">
      <Picture article={article} className="aspect-video" />
      <div className="flex flex-col gap-1">
        <Headline article={article} as="h3" className="text-lg leading-[1.2]" />
        <p className={cn(SUMMARY, "line-clamp-2 text-[0.9375rem] leading-[1.45]")}>
          {article.description}
        </p>
        <Footer article={article} />
      </div>
    </ArticleBox>
  );
}

/**
 * One section of the page under its name. Its articles take their places by importance: the lead
 * on the left, the second with rows under it in the middle, headlines without pictures on the
 * right, and the rest as cards across the page under the three columns.
 */
function Section({
  name,
  articles,
  first,
}: {
  name: string;
  articles: Article[];
  first: boolean;
}) {
  const id = useId();
  const [lead, second, ...rest] = articles;
  const rows = rest.slice(0, ROWS);
  const briefs = rest.slice(ROWS, ROWS + BRIEFS);
  const more = rest.slice(ROWS + BRIEFS);
  if (lead === undefined) {
    return null;
  }
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6">
      <h2
        id={id}
        className="border-b border-(--news-ink) pb-2 text-xl font-extrabold tracking-tight text-(--news-accent) uppercase"
      >
        {name}
      </h2>
      <div
        className={cn(
          "grid gap-x-6 gap-y-6",
          second !== undefined && "@2xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]",
          briefs.length > 0 &&
            "@5xl:grid-cols-[minmax(0,8fr)_minmax(0,6fr)_minmax(0,4.5fr)]",
        )}
      >
        <Lead article={lead} first={first} alone={second === undefined} />
        {second !== undefined && (
          <div data-part="stories" className={cn(COLUMN, "flex flex-col gap-4")}>
            <Second article={second} />
            {rows.length > 0 && (
              <div className="flex flex-col">
                {rows.map((article) => (
                  <Row key={article.id} article={article} />
                ))}
              </div>
            )}
          </div>
        )}
        {briefs.length > 0 && (
          <div
            data-part="briefs"
            // Under the two columns until the page has room for a third.
            className="flex flex-col gap-3 border-t border-(--news-rule) pt-6 @2xl:col-span-2 @5xl:col-span-1 @5xl:border-t-0 @5xl:border-l @5xl:pt-0 @5xl:pl-6"
          >
            <p className={LABEL}>In brief</p>
            <div className="grid gap-x-8 @2xl:grid-cols-2 @5xl:grid-cols-1">
              {briefs.map((article) => (
                <Brief key={article.id} article={article} />
              ))}
            </div>
          </div>
        )}
      </div>
      {more.length > 0 && (
        <div
          data-part="more"
          className="flex flex-col gap-5 border-t border-(--news-rule) pt-5"
        >
          <p className={LABEL}>More in {name}</p>
          <div className="grid gap-x-8 gap-y-8 @2xl:grid-cols-2 @4xl:grid-cols-3">
            {more.map((article) => (
              <Card key={article.id} article={article} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * The articles as the front page of a news portal: one block for each section of the site, the
 * section with the most important article first.
 */
export function FrontPage2({ articles }: { articles: Article[] }) {
  return sectionsOf(articles).map(([name, inSection], index) => (
    <div key={name} className="contents">
      {index > 0 && <Band />}
      <Section name={name} articles={inSection} first={index === 0} />
    </div>
  ));
}
