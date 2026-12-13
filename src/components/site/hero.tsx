"use client";

import { SlotImage } from "@/components/slot-image";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { SplitWords } from "@/components/motion";
import { ShopCategoryButton } from "@/components/cart/cart-buttons";
import { categoryFromKobo, pickup, type Category, type PriceItem } from "@/content/site";
import { formatNaira } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/** Centred headline, then every visible category on a green "shelf" with its from price. */
export function Hero({
  tagline,
  categories,
  priceList,
}: {
  tagline: string;
  /** Visible categories, in order. */
  categories: Category[];
  priceList: PriceItem[];
}) {
  const trust = [
    "Delivery nationwide",
    pickup.enabled ? `Pickup in ${pickup.area}` : "Quick replies on WhatsApp",
    "Pay by transfer",
  ];

  return (
    <section id="top" className="relative overflow-hidden pt-[76px] lg:pt-[88px]">
      <div className="container-luxe flex flex-col items-center gap-7 pb-14 pt-12 text-center lg:pb-20 lg:pt-20">
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="eyebrow"
        >
          {tagline}
        </motion.span>

        <h1 className="max-w-[900px] font-display text-[clamp(2.9rem,7vw,6.5rem)] leading-[0.95] tracking-[-0.01em]">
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
          transition={{ duration: 1, ease, delay: 1 }}
          className="max-w-[520px] text-[17px] leading-[1.7] text-muted lg:text-lg"
        >
          Handmade glow soaps, face and body creams, lip care and hair care, made to keep your
          skin soft, even and healthy.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease, delay: 1.15 }}
          className="flex flex-wrap justify-center gap-3"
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

        <motion.ul
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1.35 }}
          className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[13px] text-muted"
        >
          {trust.map((t) => (
            <li key={t} className="flex items-center gap-2">
              <span aria-hidden className="size-1.5 rounded-full bg-accent" />
              {t}
            </li>
          ))}
        </motion.ul>
      </div>

      {/* The shelf: cards stand on a green band that fills their lower half. */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, ease, delay: 1.2 }}
        className="relative"
      >
        <div aria-hidden className="grain absolute inset-x-0 bottom-0 top-[42%] bg-forest" />
        <div className="container-luxe relative pb-10 lg:pb-14">
          <ul className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-6 lg:gap-5">
            {categories.map((c) => {
              const from = c.showPrice ? categoryFromKobo(c.id, priceList) : null;
              return (
                <li key={c.id} className="w-[44%] shrink-0 snap-start sm:w-auto">
                  <ShopCategoryButton
                    categoryId={c.id}
                    aria-label={`Shop ${c.name}`}
                    className="group flex w-full flex-col gap-3 text-left"
                  >
                    <span className="relative block aspect-[4/5] w-full overflow-hidden rounded-card bg-surface shadow-[0_18px_40px_-24px_rgb(0_0_0/0.45)]">
                      <SlotImage
                        src={c.image}
                        fallback={c.imageFallback}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 16vw, (min-width: 640px) 30vw, 44vw"
                        className="object-cover transition-transform duration-700 ease-luxe group-hover:scale-105"
                      />
                    </span>
                    <span className="flex flex-col gap-0.5 text-cream">
                      <span className="font-display text-xl leading-tight lg:text-[22px]">{c.name}</span>
                      <span className="text-[13px] text-cream/75">
                        {from === null ? "Price on enquiry" : `from ${formatNaira(from)}`}
                      </span>
                    </span>
                  </ShopCategoryButton>
                </li>
              );
            })}
          </ul>
        </div>
      </motion.div>
    </section>
  );
}
