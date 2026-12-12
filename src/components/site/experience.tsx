"use client";

import { motion, useScroll, useSpring } from "motion/react";
import { useRef } from "react";
import { Reveal, SplitWords } from "@/components/motion";
import { experienceSteps } from "@/content/site";

export function Experience() {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <section className="py-24 lg:py-36">
      <div className="container-luxe grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-24">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <Reveal><span className="eyebrow">How it works</span></Reveal>
          <h2 className="mt-5 font-display text-[clamp(2.6rem,5.5vw,5rem)] leading-[0.98]">
            <SplitWords text="From cart to glow." />
          </h2>
          <Reveal delay={0.2} as="p" className="mt-6 max-w-[420px] text-[17px] leading-relaxed text-muted">
            Four simple steps, and the same care at every one of them.
          </Reveal>
        </div>

        <ol ref={ref} className="relative flex flex-col gap-14 pl-12 lg:gap-20 lg:pl-20">
          <span className="absolute bottom-2 left-[15px] top-2 w-px bg-line lg:left-[23px]" aria-hidden />
          <motion.span
            style={{ scaleY: progress }}
            className="absolute bottom-2 left-[15px] top-2 w-px origin-top bg-accent lg:left-[23px]"
            aria-hidden
          />
          {experienceSteps.map((step, i) => (
            <Reveal as="li" key={step.title} className="relative flex flex-col gap-3">
              <span className="absolute -left-12 top-1 grid size-8 place-items-center rounded-full border border-accent bg-bg text-[11px] font-medium text-accent-ink lg:-left-20 lg:size-12 lg:text-xs">
                0{i + 1}
              </span>
              <h3 className="font-display text-[clamp(1.8rem,3vw,2.75rem)] leading-none">{step.title}</h3>
              <p className="max-w-[460px] text-[16px] leading-relaxed text-muted">{step.body}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
