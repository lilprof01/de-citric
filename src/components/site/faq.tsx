"use client";

import { Accordion } from "radix-ui";
import { Plus } from "lucide-react";
import { Reveal, SplitWords } from "@/components/motion";
import type { Faq as FaqItem } from "@/content/copy";

export function Faq({ faqs }: { faqs: FaqItem[] }) {
  return (
    <section id="faq" className="bg-surface py-24 lg:py-36">
      <div className="container-luxe grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-24">
        <div className="flex flex-col gap-5 lg:sticky lg:top-32 lg:self-start">
          <Reveal>
            <span className="eyebrow">Good to know</span>
          </Reveal>
          <h2 className="font-display text-[clamp(2.6rem,5.5vw,5rem)] leading-[0.98]">
            <SplitWords text="Questions, answered." />
          </h2>
        </div>
        <Reveal>
          <Accordion.Root
            type="single"
            collapsible
            defaultValue="item-0"
            className="border-t border-line"
          >
            {faqs.map((f, i) => (
              <Accordion.Item key={f.q} value={`item-${i}`} className="border-b border-line">
                <Accordion.Header>
                  <Accordion.Trigger className="group flex w-full items-center justify-between gap-6 py-7 text-left font-display text-[clamp(1.35rem,2.4vw,1.9rem)] leading-tight transition-colors hover:text-accent-ink">
                    {f.q}
                    <span className="grid size-10 shrink-0 place-items-center rounded-full border border-line transition-all duration-500 group-data-[state=open]:rotate-45 group-data-[state=open]:border-accent group-data-[state=open]:bg-accent group-data-[state=open]:text-on-accent">
                      <Plus className="size-4" />
                    </span>
                  </Accordion.Trigger>
                </Accordion.Header>
                {/* forceMount keeps every answer in the HTML for search engines; h-0 keeps closed ones shut
                    after the closing animation (it has no fill mode, so the height would spring back). */}
                <Accordion.Content
                  forceMount
                  className="overflow-hidden data-[state=closed]:h-0 data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
                >
                  <p className="max-w-[620px] pb-7 text-[16px] leading-relaxed text-muted">{f.a}</p>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </Reveal>
      </div>
    </section>
  );
}
