"use client";

import { SlotImage } from "@/components/slot-image";
import { motion, useScroll, useTransform } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { Lightbox } from "@/components/lightbox";
import { SplitWords, Reveal } from "@/components/motion";
import type { GalleryImage } from "@/content/site";
import { InstagramIcon } from "@/components/icons";

const shapes = ["h-[62vh] w-[44vh]", "h-[48vh] w-[60vh]", "h-[56vh] w-[40vh]", "h-[64vh] w-[50vh]"];

export function Gallery({
  gallery,
  instagram,
  instagramHandle,
}: {
  gallery: GalleryImage[];
  instagram: string;
  instagramHandle: string;
}) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => setDistance(Math.max(0, el.scrollWidth - window.innerWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const tiles = gallery.map((g, i) => (
    <button
      key={g.id}
      type="button"
      onClick={() => setOpen(i)}
      aria-label={`View ${g.alt}`}
      className={`group relative shrink-0 snap-start overflow-hidden rounded-card bg-surface-2 ${shapes[i % shapes.length]} max-lg:h-[440px] max-lg:w-[300px]`}
    >
      <SlotImage
        src={g.src}
        fallback={g.fallback}
        alt={g.alt}
        fill
        sizes="(min-width:1024px) 40vw, 300px"
        className="object-cover transition-transform duration-[1.2s] ease-luxe group-hover:scale-110"
      />
      <span className="absolute inset-0 bg-night/0 transition-colors duration-500 group-hover:bg-night/30" />
      <span className="absolute bottom-4 left-4 bg-bg/90 px-3 py-1.5 text-[10px] font-medium tracking-[0.25em] text-ink">
        {g.label.toUpperCase()}
      </span>
      <span className="absolute right-4 top-4 grid size-11 scale-75 place-items-center rounded-full bg-accent text-on-accent opacity-0 transition-all duration-500 group-hover:scale-100 group-hover:opacity-100">
        <Plus className="size-5" />
      </span>
    </button>
  ));

  const heading = (
    <div className="flex w-[min(90vw,420px)] shrink-0 flex-col justify-center gap-6 pr-6">
      <span className="eyebrow">The gallery</span>
      <h2 className="font-display text-[clamp(2.6rem,5.5vw,5rem)] leading-[0.98]">
        <SplitWords text="The looks we love." />
      </h2>
      <p className="text-[16px] leading-relaxed text-muted">A few looks that inspire us. For our latest work, follow the studio on Instagram and TikTok.</p>
      <a href={instagram} target="_blank" rel="noopener" className="inline-flex items-center gap-3 text-[12px] font-medium tracking-[0.22em] text-accent-ink">
        <InstagramIcon className="size-5" /> {instagramHandle.toUpperCase()}
      </a>
    </div>
  );

  return (
    <div id="gallery">
      <section ref={section} className="relative hidden lg:block" style={{ height: `calc(100vh + ${distance}px)` }}>
        <div className="sticky top-0 flex h-screen items-center overflow-hidden">
          <motion.div ref={track} style={{ x }} className="flex items-center gap-8 pl-[max(64px,calc((100vw-1360px)/2+64px))] pr-16">
            {heading}
            {tiles}
          </motion.div>
        </div>
      </section>

      <section className="py-24 lg:hidden">
        <div className="container-luxe mb-10">
          <Reveal>{heading}</Reveal>
        </div>
        <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none]" data-lenis-prevent-wheel>
          {tiles}
        </div>
      </section>

      <Lightbox images={gallery} index={open} onChange={setOpen} onClose={() => setOpen(null)} />
    </div>
  );
}
