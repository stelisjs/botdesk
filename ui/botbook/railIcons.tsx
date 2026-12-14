import { useId, type ReactNode } from "react";

/** An icon on the rail: outlined, or filled for the open page. */
export type RailIcon = (props: {
  filled: boolean;
  className?: string;
}) => ReactNode;

/**
 * Draws a rail icon from its outline and the lines inside it. Outlined, both are strokes.
 * Filled, the outline is solid and the inner lines are cut out of it, so they show
 * whatever is behind the icon.
 */
export function railIcon(outline: string, inner?: string): RailIcon {
  return function Icon({ filled, className }) {
    const mask = useId();
    return (
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      >
        {filled ? (
          <>
            <mask id={mask}>
              <path d={outline} fill="white" stroke="white" />
              {inner && <path d={inner} stroke="black" />}
              <path d={outline} stroke="white" />
            </mask>
            <rect
              width="24"
              height="24"
              fill="currentColor"
              stroke="none"
              mask={`url(#${mask})`}
            />
          </>
        ) : (
          <>
            <path d={outline} />
            {inner && <path d={inner} />}
          </>
        )}
      </svg>
    );
  };
}

export const SendIcon = railIcon(
  "M11.7 20.33 21.5 3.5h-19l6.72 6.58 2.48 10.25Z",
  "M21.5 3.5 9.22 10.08",
);

const square = (x: number, y: number) =>
  `M${x + 1} ${y}h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1Z`;

/** Four squares: the apps. */
export const AppsIcon = railIcon(
  [square(3, 3), square(14, 3), square(14, 14), square(3, 14)].join(""),
);
