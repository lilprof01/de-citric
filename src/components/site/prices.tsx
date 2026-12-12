"use client";

import { motion } from "motion/react";
import { Tabs } from "radix-ui";
import { useState } from "react";
import { useCart } from "@/components/cart/cart-provider";
import { BadgeCheck, Truck, Wallet } from "lucide-react";
import { Reveal, SplitWords } from "@/components/motion";
import { policyItems } from "@/content/copy";
import type { Category, PriceItem } from "@/content/site";
import { whatsappLink } from "@/lib/utils";
import { PriceRowContent, priceRowClass } from "./price-row";

const policyIcons = [Wallet, Truck, BadgeCheck];

export function Prices({
  categories: allCategories,
  priceList,
  whatsapp,
}: {
  categories: Category[];
  priceList: PriceItem[];
  whatsapp: string;
}) {
  const items = priceList.filter((p) => p.visible);
  const categories = allCategories
    .filter((c) => c.visible && items.some((p) => p.categoryId === c.id))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const { shownCategory } = useCart();
  const [picked, setPicked] = useState<string | undefined>();
  const [hovered, setHovered] = useState<string | null>(null);
  // A category card's "shop" button wins until the visitor picks a tab themselves.
  const [lastShown, setLastShown] = useState(shownCategory);
  if (shownCategory !== lastShown) {
    setLastShown(shownCategory);
    if (shownCategory) setPicked(shownCategory);
  }
  const tab = picked && categories.some((c) => c.id === picked) ? picked : categories[0]?.id;

  return (
    <section id="prices" className="bg-surface py-24 lg:py-36">
      <div className="container-luxe">
        <div className="mx-auto flex max-w-[760px] flex-col items-center gap-5 text-center">
          <Reveal>
            <span className="eyebrow">Shop</span>
          </Reveal>
          <h2 className="font-display text-[clamp(2.6rem,6vw,5.5rem)] leading-[0.98]">
            <SplitWords text="Our products, fairly priced." />
          </h2>
          <Reveal
            delay={0.15}
            as="p"
            className="max-w-[520px] text-[17px] leading-relaxed text-muted"
          >
            Our current prices. Prices are fixed. Tap Add to put products in your cart, then
            order for pickup or delivery.
          </Reveal>
        </div>

        <Tabs.Root
          value={tab}
          onValueChange={setPicked}
          className="mx-auto mt-14 max-w-[900px]"
        >
          <Reveal>
            <Tabs.List
              aria-label="Product categories"
              onMouseLeave={() => setHovered(null)}
              className="flex flex-wrap justify-center gap-1 border-b border-line pb-px sm:gap-2"
            >
              {categories.map((c) => (
                <Tabs.Trigger
                  key={c.id}
                  value={c.id}
                  onMouseEnter={() => setHovered(c.id)}
                  className="relative cursor-pointer px-3 py-4 text-[11px] font-medium tracking-[0.2em] text-muted transition-colors hover:text-ink data-[state=active]:text-ink sm:px-5 sm:text-[12px]"
                >
                  {c.name.toUpperCase()}
                  {(hovered ?? tab) === c.id && (
                    <motion.span
                      layoutId="price-tab"
                      className="absolute inset-x-3 -bottom-px h-0.5 bg-accent"
                      transition={{ type: "spring", stiffness: 400, damping: 34 }}
                    />
                  )}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
          </Reveal>

          {categories.map((c) => (
            <Tabs.Content key={c.id} value={c.id} forceMount className="data-[state=inactive]:hidden">
              {/* Every category stays in the HTML (hidden via CSS) so search engines and AI see all prices. */}
              <motion.ul
                initial="hidden"
                animate={tab === c.id ? "show" : "hidden"}
                variants={{ show: { transition: { staggerChildren: 0.04 } } }}
                className="mt-6"
              >
                {items
                  .filter((p) => p.categoryId === c.id)
                  .sort((a, b) => a.sortOrder - b.sortOrder)
                  .map((p) => (
                    <motion.li
                      key={p.id}
                      variants={{
                        hidden: { opacity: 0, y: 14 },
                        show: {
                          opacity: 1,
                          y: 0,
                          transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
                        },
                      }}
                      className={priceRowClass}
                    >
                      <PriceRowContent item={p} />
                    </motion.li>
                  ))}
              </motion.ul>
            </Tabs.Content>
          ))}
        </Tabs.Root>

        <div className="mx-auto mt-16 max-w-[1100px] border border-line bg-line">
          <div className="grid grid-cols-1 gap-px bg-line md:grid-cols-3">
            {policyItems().map((p, i) => {
              const Icon = policyIcons[i % policyIcons.length];
              return (
                <Reveal key={p.title} delay={i * 0.06} className="flex gap-4 bg-bg p-6 lg:p-7">
                  <Icon className="mt-0.5 size-5 shrink-0 text-accent-ink" aria-hidden />
                  <div className="flex flex-col gap-1">
                    <span className="text-[15px] font-medium">{p.title}</span>
                    <span className="text-[14px] leading-relaxed text-muted">{p.body}</span>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>

        <Reveal className="mt-12 flex justify-center">
          <a
            href={whatsappLink(whatsapp, "Hi De-citric, can you help me choose products for my skin?")}
            target="_blank"
            rel="noopener"
            className="inline-flex h-14 items-center bg-ink px-8 text-[12px] font-semibold tracking-[0.22em] text-bg transition-colors duration-300 hover:bg-accent hover:text-on-accent"
          >
            NOT SURE WHAT TO PICK? ASK US
          </a>
        </Reveal>
      </div>
    </section>
  );
}
