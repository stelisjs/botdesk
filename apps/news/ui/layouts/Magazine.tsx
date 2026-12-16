import type { Article } from "../../schema.ts";
import { cn } from "../../../../ui/botdesk/lib/utils.ts";
import { ArticleBox, Footer, Headline, Picture, SUMMARY } from "../Article.tsx";

/**
 * The articles as a grid of pictures, each over its headline: for a site whose pictures say as
 * much as its headlines. The most important article takes two columns where the page has three.
 */
export function Magazine({ articles }: { articles: Article[] }) {
  return (
    <div className="grid gap-x-8 gap-y-10 @2xl:grid-cols-2 @5xl:grid-cols-3">
      {articles.map((article, index) => (
        <ArticleBox
          key={article.id}
          article={article}
          className={cn(
            "flex flex-col gap-3",
            index === 0 && "@5xl:col-span-2",
          )}
        >
          <Picture
            article={article}
            lead={index === 0}
            className={
              index === 0 ? "aspect-[4/3] @5xl:aspect-video" : "aspect-[4/3]"
            }
          />
          <div className="flex flex-col gap-1.5">
            <Headline
              article={article}
              as="h2"
              className={
                index === 0
                  ? "text-xl leading-[1.15] @5xl:text-[1.75rem] @5xl:leading-[1.1]"
                  : "text-xl leading-[1.15]"
              }
            />
            <p className={cn(SUMMARY, "line-clamp-3 leading-[1.45]")}>
              {article.description}
            </p>
            <Footer article={article} />
          </div>
        </ArticleBox>
      ))}
    </div>
  );
}
