import type { Article } from "../../schema.ts";
import { cn } from "../../../../ui/botdesk/lib/utils.ts";
import { ArticleBox, Footer, Headline, Picture, SUMMARY } from "../Article.tsx";
import { Band, Part } from "./parts.tsx";

/** How many articles sit in the row under the lead. */
const TOP_STORIES = 3;

/** The first article: its picture beside the headline when the page is wide, above it when not. */
function Lead({ article }: { article: Article }) {
  return (
    <ArticleBox
      article={article}
      className="grid gap-x-8 gap-y-5 @3xl:grid-cols-[7fr_5fr]"
    >
      <Picture article={article} lead className="aspect-video" />
      <div className="flex flex-col gap-3 self-center">
        <Headline
          article={article}
          as="h2"
          className="text-[clamp(1.75rem,1.1rem+2.4cqi,3rem)] leading-[1.08]"
        />
        <p className={cn(SUMMARY, "text-[1.0625rem] leading-[1.5]")}>
          {article.description}
        </p>
        <Footer article={article} />
      </div>
    </ArticleBox>
  );
}

/**
 * An article of the row under the lead. Its picture is over the text in a narrow column, and
 * beside it when the article has the page's width to itself.
 */
function TopStory({ article }: { article: Article }) {
  return (
    <div className="@container">
      <ArticleBox
        article={article}
        className="grid gap-x-6 gap-y-3 @xl:grid-cols-[2fr_3fr]"
      >
        <Picture article={article} className="aspect-video" />
        <div className="flex flex-col gap-1.5">
          <Headline
            article={article}
            as="h3"
            className="text-[1.375rem] leading-[1.15]"
          />
          <p
            className={cn(
              SUMMARY,
              "line-clamp-4 text-[0.9375rem] leading-[1.45]",
            )}
          >
            {article.description}
          </p>
          <Footer article={article} />
        </div>
      </ArticleBox>
    </div>
  );
}

/** An article below the top stories: a line of the list, its picture small beside it. */
function Story({ article }: { article: Article }) {
  return (
    <ArticleBox
      article={article}
      className="flex items-start gap-5 border-b border-dotted border-(--news-ink)/40 py-5"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Headline article={article} as="h3" className="text-lg leading-[1.2]" />
        <p className={cn(SUMMARY, "line-clamp-3 leading-[1.45]")}>
          {article.description}
        </p>
        <Footer article={article} />
      </div>
      <Picture article={article} className="aspect-[4/3] w-32 shrink-0" />
    </ArticleBox>
  );
}

/** The articles as a news site's front page: the lead, a row of top stories, then the rest. */
export function FrontPage({ articles }: { articles: Article[] }) {
  const [lead, ...rest] = articles;
  const top = rest.slice(0, TOP_STORIES);
  const more = rest.slice(TOP_STORIES);
  return (
    <>
      {lead !== undefined && <Lead article={lead} />}
      {top.length > 0 && (
        <>
          <Band />
          <Part
            name="Top stories"
            className="grid gap-8 @3xl:auto-cols-fr @3xl:grid-flow-col"
          >
            {top.map((article) => (
              <TopStory key={article.id} article={article} />
            ))}
          </Part>
        </>
      )}
      {more.length > 0 && (
        <>
          <Band />
          <Part
            name="More news"
            className="-mt-5 grid gap-x-10 @3xl:grid-cols-2"
          >
            {more.map((article) => (
              <Story key={article.id} article={article} />
            ))}
          </Part>
        </>
      )}
    </>
  );
}
