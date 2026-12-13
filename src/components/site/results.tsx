"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronsLeftRight, ImageIcon } from "lucide-react";
import { Reveal, SplitWords } from "@/components/motion";
import { InstagramIcon } from "@/components/icons";
import type { ResultPair, ResultPhoto } from "@/content/site";

/** Before/after results: one drag slider per pair (slots edited in the back office Photos page). */
export function Results({
  results,
  instagram,
  instagramHandle,
}: {
  results: ResultPair[];
  instagram: string;
  instagramHandle: string;
}) {
  return (
    <section id="results" className="relative py-24 lg:py-36">
      <div className="container-luxe">
        <div className="mb-12 flex flex-col justify-between gap-8 lg:mb-16 lg:flex-row lg:items-end">
          <div className="flex flex-col gap-5">
            <Reveal>
              <span className="eyebrow">Results</span>
            </Reveal>
            <h2 className="max-w-[720px] font-display text-[clamp(2.6rem,6vw,5.5rem)] leading-[0.98]">
              <SplitWords text="Real skin, real glow." />
            </h2>
          </div>
          <Reveal delay={0.2} className="flex max-w-[380px] flex-col gap-5">
            <p className="text-[17px] leading-relaxed text-muted">
              Before and after photos from our customers. Drag the line to compare.
            </p>
            <a
              href={instagram}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-3 text-[12px] font-medium tracking-[0.22em] text-accent-ink"
            >
              <InstagramIcon className="size-5" /> {instagramHandle.toUpperCase()}
            </a>
          </Reveal>
        </div>

        <ul className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
          {results.map((pair, i) => (
            <Reveal as="li" key={pair.id} delay={(i % 3) * 0.08} y={24}>
              <Compare pair={pair} n={i + 1} />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Compare({ pair, n }: { pair: ResultPair; n: number }) {
  const [pos, setPos] = useState(50);

  return (
    <figure className="relative aspect-[4/5] select-none overflow-hidden rounded-card bg-surface-2">
      <Photo photo={pair.after} side="after" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <Photo photo={pair.before} side="before" />
      </div>

      {/* The whole frame is the range track: drag anywhere, or Tab + arrow keys. pan-y keeps page scrolling on phones. */}
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label={`Result ${n}: slide to compare before and after`}
        aria-valuetext={`${pos}% before`}
        className="peer absolute inset-0 z-10 m-0 size-full cursor-ew-resize appearance-none opacity-0 [touch-action:pan-y]"
      />

      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white/90 shadow-[0_0_8px_rgb(0_0_0/0.25)]"
        style={{ left: `${pos}%` }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-night shadow-md ring-accent ring-offset-2 peer-focus-visible:ring-2 sm:size-11"
        style={{ left: `${pos}%` }}
      >
        <ChevronsLeftRight className="size-4 sm:size-5" />
      </span>

      <figcaption className="pointer-events-none absolute inset-x-2 top-2 flex justify-between text-[9px] font-medium tracking-[0.22em] text-ink sm:inset-x-3 sm:top-3 sm:text-[10px]">
        <span className="bg-bg/90 px-2 py-1 sm:px-2.5">BEFORE</span>
        <span className="bg-bg/90 px-2 py-1 sm:px-2.5">AFTER</span>
      </figcaption>
    </figure>
  );
}

function Photo({ photo, side }: { photo: ResultPhoto; side: "before" | "after" }) {
  if (photo.src) {
    return (
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        sizes="(min-width:1024px) 30vw, 50vw"
        className="pointer-events-none object-cover"
        draggable={false}
      />
    );
  }
  // Nothing uploaded yet: a plain frame, icon centred in its own half so the slider still reads.
  return (
    <div
      className={`absolute inset-0 flex items-center ${side === "before" ? "justify-start bg-surface-2 pl-[18%]" : "justify-end bg-accent/10 pr-[18%]"}`}
    >
      <ImageIcon aria-hidden className="size-6 text-muted/60 sm:size-8" />
    </div>
  );
}
