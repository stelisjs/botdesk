import { useId, type ReactNode } from "react";
import { cn } from "../../../../ui/botdesk/lib/utils.ts";

/** A band of dots across the page, which closes the part above it. */
export function Band({ className }: { className?: string }) {
  return <div aria-hidden className={cn("news-dots h-2", className)} />;
}

/** The words over a part of the page, in the accent, with a line from them to the page's edge. */
const LABEL =
  "flex items-center gap-3 text-lg font-bold text-(--news-accent) after:h-px after:flex-1 after:bg-(--news-accent)";

/** A part of the page under its name. */
export function Part({
  name,
  className,
  children,
}: {
  name: string;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6">
      <h2 id={id} className={LABEL}>
        {name}
      </h2>
      <div className={className}>{children}</div>
    </section>
  );
}
