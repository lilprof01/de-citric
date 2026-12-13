"use client";

import { ArrowLeft, ArrowRight, Star } from "lucide-react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Reveal, SplitWords } from "@/components/motion";
import type { Review } from "@/content/site";
import { cn } from "@/lib/utils";
import { ReviewImage } from "./review-image";

const ADVANCE_MS = 6000;

/**
 * One review at a time on a dark band: swipe on phones, arrows and dots everywhere.
 * Moves on every 6s; pauses while hovered, focused or touched, and never with reduced motion.
 */
export function Reviews({
  reviews,
  tiktok,
  tiktokHandle,
}: {
  reviews: Review[];
  tiktok: string;
  tiktokHandle: string;
}) {
  const list = reviews.filter((r) => r.visible);
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();

  const go = (i: number) => {
    const el = track.current;
    if (!el || list.length === 0) return;
    const next = (i + list.length) % list.length;
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };
  // Restarts on every change of slide, so a manual move also gets a full 6s.
  useEffect(() => {
    const el = track.current;
    if (!el || paused || reduceMotion || list.length < 2) return;
    const t = setTimeout(() => {
      el.scrollTo({ left: ((active + 1) % list.length) * el.clientWidth, behavior: "smooth" });
    }, ADVANCE_MS);
    return () => clearTimeout(t);
  }, [active, paused, reduceMotion, list.length]);

  const onScroll = () => {
    const el = track.current;
    if (el && el.clientWidth > 0) setActive(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <section
      id="reviews"
      className="grain relative overflow-hidden bg-night py-24 text-cream lg:py-32"
    >
      <div className="container-luxe flex flex-col items-center gap-5 text-center">
        <Reveal>
          <span className="eyebrow text-citrus">Kind words</span>
        </Reveal>
        <h2 className="max-w-[760px] font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.98]">
          <SplitWords text="Loved across Nigeria." />
        </h2>
        <Reveal delay={0.15} as="p" className="text-[15px] tracking-[0.08em] text-cream/70">
          <a
            href={tiktok}
            target="_blank"
            rel="noopener"
            className="underline-offset-4 transition-colors hover:text-citrus hover:underline"
          >
            Follow us on TikTok · {tiktokHandle}
          </a>
        </Reveal>
      </div>

      {list.length > 0 && (
        <Reveal delay={0.2} className="container-luxe mt-12 lg:mt-16">
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            onTouchStart={() => setPaused(true)}
            onTouchEnd={() => setPaused(false)}
          >
            <ul
              ref={track}
              onScroll={onScroll}
              aria-label="Customer reviews"
              className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {list.map((r, i) => (
                <li
                  key={r.id}
                  aria-label={`Review ${i + 1} of ${list.length}`}
                  className="flex w-full shrink-0 snap-center flex-col items-center gap-7 px-2 text-center"
                >
                  {r.image && (
                    <div className="w-full max-w-[420px] overflow-hidden rounded-card">
                      <ReviewImage
                        src={r.image.src}
                        author={r.author}
                        service={r.service}
                        hiddenCopy={false}
                      />
                    </div>
                  )}
                  {r.rating > 0 && (
                    <div
                      className="flex gap-1.5 text-citrus"
                      aria-label={`${r.rating} out of 5 stars`}
                    >
                      {Array.from({ length: r.rating }).map((_, s) => (
                        <Star key={s} className="size-5 fill-current" aria-hidden />
                      ))}
                    </div>
                  )}
                  {r.body && (
                    <p className="max-w-[880px] font-display text-[clamp(1.75rem,3.6vw,3rem)] italic leading-[1.15]">
                      &ldquo;{r.body}&rdquo;
                    </p>
                  )}
                  <p className="text-[14px] tracking-[0.06em]">
                    <span className="text-citrus">{r.author}</span>
                    {r.service && <span className="text-cream/70"> · {r.service}</span>}
                  </p>
                </li>
              ))}
            </ul>

            {list.length > 1 && (
              <div className="mt-10 flex items-center justify-center gap-6">
                <button
                  type="button"
                  onClick={() => go(active - 1)}
                  aria-label="Previous review"
                  className="grid size-11 place-items-center rounded-full border border-cream/25 transition-colors hover:border-citrus hover:text-citrus"
                >
                  <ArrowLeft className="size-4" />
                </button>
                <div className="flex gap-2">
                  {list.map((r, i) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => go(i)}
                      aria-label={`Show review ${i + 1}`}
                      aria-current={i === active}
                      className="grid size-6 place-items-center"
                    >
                      <span
                        className={cn(
                          "block h-1.5 rounded-full transition-all duration-300",
                          i === active ? "w-6 bg-citrus" : "w-1.5 bg-cream/35",
                        )}
                      />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => go(active + 1)}
                  aria-label="Next review"
                  className="grid size-11 place-items-center rounded-full border border-cream/25 transition-colors hover:border-citrus hover:text-citrus"
                >
                  <ArrowRight className="size-4" />
                </button>
              </div>
            )}
          </div>
        </Reveal>
      )}

      <div className="container-luxe mt-12 flex justify-center">
        <Link
          href="/review"
          className="text-[15px] tracking-[0.06em] text-cream/70 underline-offset-4 transition-colors hover:text-citrus hover:underline"
        >
          Tried De-citric? Leave a review →
        </Link>
      </div>
    </section>
  );
}
