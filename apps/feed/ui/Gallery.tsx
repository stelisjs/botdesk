import { ChevronLeftIcon, ChevronRightIcon, ImageOffIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Slide } from "../gallery.ts";
import { cn } from "../../../ui/botbook/lib/utils.ts";

const smooth = () =>
  matchMedia("(prefers-reduced-motion: no-preference)").matches
    ? "smooth"
    : "instant";

/** A slide's picture, or a grey box with a broken picture when it does not load. */
function Picture({ src, eager }: { src: string; eager: boolean }) {
  const [failed, setFailed] = useState(false);
  const box = "aspect-video w-full rounded-lg bg-foreground/[0.06]";
  if (failed) {
    return (
      <div
        aria-hidden
        className={cn(box, "flex items-center justify-center")}
      >
        <ImageOffIcon className="size-6 text-muted-foreground/60" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      loading={eager ? "eager" : "lazy"}
      draggable={false}
      className={cn(box, "block object-cover")}
      onError={() => setFailed(true)}
    />
  );
}

function SlideView({
  slide: { picture, title, description, link },
  position,
  count,
}: {
  slide: Slide;
  position: number;
  count: number;
}) {
  return (
    <figure
      role="group"
      aria-roledescription="slide"
      aria-label={`${position + 1} of ${count}`}
      className="flex w-full shrink-0 snap-center snap-always flex-col gap-2"
    >
      <Picture src={picture} eager={position === 0} />
      <figcaption className="flex flex-col gap-0.5 px-0.5">
        <span className="text-[15px] leading-5 font-semibold">
          {link === undefined ? (
            title
          ) : (
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              {title}
            </a>
          )}
        </span>
        {description !== undefined && (
          <span className="text-sm leading-5 text-muted-foreground">
            {description}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

const arrow =
  "pointer-events-auto flex size-8 touch-manipulation items-center justify-center rounded-full bg-card/90 text-foreground shadow-sm ring-1 ring-foreground/10 backdrop-blur-sm transition-opacity outline-none hover:bg-card focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-0";

/**
 * A post's pictures, one at a time. The track scrolls and snaps natively, so a swipe moves it;
 * the arrows and dots scroll it too. Which slide shows comes from where the track rests.
 */
export function Gallery({ slides, label }: { slides: Slide[]; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const previous = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  /** The slide the track shows, or is scrolling to. */
  const [current, setCurrent] = useState(0);
  /** What the status says once a move ends; empty until the user moves. */
  const [status, setStatus] = useState("");
  /** The slide a click scrolls to, so a second click goes on from it. */
  const target = useRef<number | null>(null);
  const count = slides.length;

  const nearest = () => {
    const { scrollLeft, clientWidth } = track.current!;
    return clientWidth === 0 ? null : Math.round(scrollLeft / clientWidth);
  };

  useEffect(() => {
    const element = track.current!;
    let frame = 0;
    const onScroll = () => {
      if (target.current !== null || frame !== 0) {
        return;
      }
      frame = requestAnimationFrame(() => {
        frame = 0;
        const at = nearest();
        if (at !== null) {
          setCurrent(at);
        }
      });
    };
    const onScrollEnd = () => {
      target.current = null;
      const at = nearest();
      if (at !== null) {
        setCurrent(at);
        setStatus(`Slide ${at + 1} of ${count}`);
      }
    };
    element.addEventListener("scroll", onScroll, { passive: true });
    element.addEventListener("scrollend", onScrollEnd);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("scroll", onScroll);
      element.removeEventListener("scrollend", onScrollEnd);
    };
  }, [count]);

  const go = (to: number) => {
    const from = target.current ?? current;
    if (to === from || to < 0 || to >= count) {
      return;
    }
    target.current = to;
    setCurrent(to);
    setStatus(`Slide ${to + 1} of ${count}`);
    const element = track.current!;
    element.scrollTo?.({ left: to * element.clientWidth, behavior: smooth() });
    // A disabled button drops its focus: hand it to the other arrow.
    if (to === 0 && document.activeElement === previous.current) {
      next.current?.focus();
    } else if (to === count - 1 && document.activeElement === next.current) {
      previous.current?.focus();
    }
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      className="flex flex-col gap-2"
    >
      <div className="relative">
        {count > 1 && (
          // Over the picture only, and the track still scrolls between the arrows.
          <div className="pointer-events-none absolute inset-x-0 top-0 z-1 flex aspect-video items-center justify-between px-2">
            <button
              ref={previous}
              type="button"
              aria-label="Previous picture"
              disabled={current === 0}
              className={arrow}
              onClick={() => go((target.current ?? current) - 1)}
            >
              <ChevronLeftIcon className="size-4" />
            </button>
            <button
              ref={next}
              type="button"
              aria-label="Next picture"
              disabled={current === count - 1}
              className={arrow}
              onClick={() => go((target.current ?? current) + 1)}
            >
              <ChevronRightIcon className="size-4" />
            </button>
          </div>
        )}
        <div
          ref={track}
          tabIndex={0}
          role="group"
          aria-label="Pictures"
          className="flex touch-manipulation snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-lg outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring motion-safe:scroll-smooth"
        >
          {slides.map((slide, position) => (
            <SlideView
              key={position}
              slide={slide}
              position={position}
              count={count}
            />
          ))}
        </div>
      </div>
      {count > 1 && (
        <nav aria-label="Choose a picture" className="flex justify-center">
          {slides.map(({ title }, position) => (
            <button
              key={position}
              type="button"
              aria-label={`Picture ${position + 1}: ${title}`}
              aria-current={position === current ? "true" : undefined}
              className="group flex size-6 touch-manipulation items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => go(position)}
            >
              <span className="size-1.5 rounded-full bg-foreground/25 transition-all group-hover:bg-foreground/50 group-aria-[current=true]:w-4 group-aria-[current=true]:bg-foreground/70" />
            </button>
          ))}
        </nav>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </section>
  );
}
