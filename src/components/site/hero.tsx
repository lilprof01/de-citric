"use client";

import { SlotImage } from "@/components/slot-image";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { SplitWords } from "@/components/motion";
import type { ImageDefault } from "@/content/images";
import { pickup } from "@/content/site";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero({
  tagline,
  image,
  range,
}: {
  tagline: string;
  /** Visible category names, in order; the photo overlay shows the first three. */
  range: string[];
  image: ImageDefault;
}) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "-30%"]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <section
      ref={ref}
      id="top"
      className="relative min-h-[100svh] overflow-hidden pt-[76px] lg:pt-[88px]"
    >
      <div className="container-luxe grid min-h-[calc(100svh-76px)] grid-cols-1 gap-10 pb-10 lg:min-h-[calc(100svh-88px)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:pb-12">
        <motion.div
          style={{ y: textY, opacity: fade }}
          className="relative z-10 flex flex-col justify-center gap-8 pt-6 lg:pt-0"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="flex items-center gap-4"
          >
            <motion.span
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.2, ease, delay: 0.3 }}
              className="h-px w-12 origin-left bg-accent"
            />
            <span className="eyebrow">{tagline}</span>
          </motion.div>

          <h1 className="font-display text-[clamp(3rem,6.2vw,6.25rem)] leading-[0.95] tracking-[-0.01em]">
            <SplitWords
              text="Skin care that lets you glow."
              immediate
              delay={0.35}
              stagger={0.08}
              wordClassName={(w) => (w.startsWith("glow") ? "text-accent-ink" : undefined)}
            />
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease, delay: 1.1 }}
            className="max-w-[460px] text-[17px] leading-[1.75] text-muted lg:text-lg"
          >
            Handmade glow soaps, face and body creams, lip care and hair care, made to keep your
            skin soft, even and healthy.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease, delay: 1.25 }}
            className="flex flex-wrap gap-3"
          >
            <a
              href="#prices"
              className="group inline-flex h-14 items-center gap-3 bg-accent px-8 text-[12px] font-semibold tracking-[0.22em] text-on-accent transition-colors duration-300 hover:bg-ink hover:text-bg"
            >
              SHOP NOW
              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
            <a
              href="#services"
              className="inline-flex h-14 items-center border border-ink/25 px-8 text-[12px] font-medium tracking-[0.22em] transition-colors duration-300 hover:border-accent hover:text-accent-ink"
            >
              SHOP BY CATEGORY
            </a>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.5 }}
            className="mt-2 grid max-w-[520px] grid-cols-3 gap-3 border-t border-line pt-6 sm:gap-6"
          >
            {[
              ["Nationwide", "Delivery"],
              pickup.enabled ? ["Pickup", `${pickup.area} only`] : ["WhatsApp", "Quick replies"],
              ["Transfer", "Easy payment"],
            ].map(([v, l]) => (
              <div key={l} className="flex flex-col gap-1">
                <dt className="sr-only">{l}</dt>
                <dd className="font-display text-[clamp(1.15rem,5vw,1.625rem)] leading-none lg:text-[30px]">{v}</dd>
                <dd className="text-[12px] tracking-[0.08em] text-muted">{l}</dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        <div className="relative min-h-[62svh] lg:min-h-0">
          <motion.div
            initial={{ clipPath: "inset(100% 0% 0% 0% round 16px)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0% round 16px)" }}
            transition={{ duration: 1.6, ease: [0.76, 0, 0.24, 1], delay: 0.1 }}
            className="grain absolute inset-0 overflow-hidden rounded-card bg-night"
          >
            <motion.div style={{ y: imageY, scale: imageScale }} className="absolute inset-0">
              <motion.div
                initial={{ scale: 1.3 }}
                animate={{ scale: 1 }}
                transition={{ duration: 2.2, ease }}
                className="absolute inset-0"
              >
                <SlotImage
                  src={image.src}
                  fallback={image.fallback}
                  alt={image.alt}
                  fill
                  preload
                  sizes="(min-width: 1024px) 48vw, 100vw"
                  className="object-cover object-[50%_30%]"
                />
              </motion.div>
            </motion.div>
            <div className="absolute inset-0 bg-gradient-to-t from-night/60 via-transparent to-transparent" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease, delay: 1.6 }}
            className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4 text-cream sm:left-8 sm:right-8"
          >
            <div className="flex flex-col gap-2 rounded-card border border-white/15 bg-night/40 px-5 py-4 backdrop-blur-md">
              <span className="text-[10px] tracking-[0.3em] text-citrus">SHOP THE RANGE</span>
              <span className="font-display text-xl sm:text-2xl">{range.slice(0, 3).join(" · ")}</span>
            </div>
            <span className="hidden font-display text-sm tracking-[0.3em] [writing-mode:vertical-rl] sm:block">
              DELIVERY NATIONWIDE
            </span>
          </motion.div>
        </div>
      </div>

      <motion.a
        href="#services"
        style={{ opacity: fade }}
        aria-label="Scroll to services"
        className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[10px] tracking-[0.3em] text-muted lg:flex"
      >
        SCROLL
        <motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 2, repeat: Infinity }}>
          <ArrowDown className="size-4" />
        </motion.span>
      </motion.a>
    </section>
  );
}
