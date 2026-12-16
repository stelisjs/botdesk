import type { Article } from "../../schema.ts";
import { cn } from "../../../../ui/botdesk/lib/utils.ts";
import { ArticleBox, Footer, Headline, Picture, SUMMARY } from "../Article.tsx";

/**
 * The articles as one numbered column, the most important first: for a site that is itself a
 * list, such as a link aggregator, and for reading every headline in order.
 */
export function List({ articles }: { articles: Article[] }) {
  return (
    <ol className="mx-auto flex w-full max-w-3xl flex-col">
      {articles.map((article, index) => (
        <li
          key={article.id}
          className="border-b border-dotted border-(--news-ink)/40 last:border-0"
        >
          <ArticleBox article={article} className="flex items-start gap-4 py-5">
            <span
              aria-hidden
              className="w-9 shrink-0 pt-0.5 text-right font-serif text-2xl leading-none font-bold text-(--news-accent) tabular-nums"
            >
              {index + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Headline
                article={article}
                as="h2"
                className="text-xl leading-[1.2]"
              />
              <p className={cn(SUMMARY, "line-clamp-3 leading-[1.45]")}>
                {article.description}
              </p>
              <Footer article={article} />
            </div>
            <Picture
              article={article}
              lead={index === 0}
              className="aspect-square w-20 shrink-0"
            />
          </ArticleBox>
        </li>
      ))}
    </ol>
  );
}
