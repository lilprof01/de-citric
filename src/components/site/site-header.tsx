"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useLenis } from "lenis/react";
import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
/** A sub-page link (none yet; kept for future collection pages). */
type ServicePageLink = { slug: string; label: string; href: string };
import { navLinks } from "@/content/site";
import { cn } from "@/lib/utils";
import { CartButton } from "@/components/cart/cart-buttons";
import { useCart } from "@/components/cart/cart-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { InstagramIcon, TikTokIcon } from "@/components/icons";

/** `home` = false on other pages: section links then point at the home page ("/#prices"). */
export function SiteHeader({
  name,
  instagram,
  tiktok,
  home = true,
  pages = [],
}: {
  name: string;
  instagram: string;
  tiktok: string;
  home?: boolean;
  /** Visible service landing pages, listed under "Services". */
  pages?: ServicePageLink[];
}) {
  const base = home ? "" : "/";
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const { setOpen: setCartOpen } = useCart();
  const lenis = useLenis();

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setSolid(y > 40);
    setHidden(y > 400 && y > prev && !open);
  });

  const toggle = (next: boolean) => {
    setOpen(next);
    if (next) lenis?.stop();
    else lenis?.start();
  };

  return (
    <>
      <motion.header
        animate={{ y: hidden ? "-100%" : "0%" }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500",
          solid && !open
            ? "border-b border-line/70 bg-bg/80 backdrop-blur-xl"
            : "border-b border-transparent",
        )}
      >
        <div className="container-luxe flex h-[76px] items-center justify-between gap-6 lg:h-[88px]">
          <a
            href={home ? "#top" : "/"}
            className={cn("relative z-10 flex flex-col leading-none", open && "text-cream")}
            aria-label={`${name} home`}
          >
            <span className="whitespace-nowrap font-display text-[21px] tracking-[0.14em] sm:text-[24px] sm:tracking-[0.2em] lg:text-[28px]">DE-CITRIC</span>
            <span className="mt-1 text-[9px] tracking-[0.42em] text-accent-ink">SKINCARE</span>
          </a>

          <nav
            aria-label="Main"
            className="hidden items-center gap-9 text-[13px] font-medium tracking-[0.2em] lg:flex"
          >
            {navLinks.map((l) =>
              l.href === "#services" && pages.length > 0 ? (
                <div key={l.href} className="group/menu relative">
                  <a href={base + l.href} aria-haspopup="true" className="group relative flex items-center gap-1.5 py-2 uppercase">
                    {l.label}
                    <ChevronDown className="size-3.5 transition-transform duration-300 group-hover/menu:rotate-180 group-focus-within/menu:rotate-180" aria-hidden />
                    <span className="absolute inset-x-0 bottom-0 h-px origin-right scale-x-0 bg-accent transition-transform duration-500 ease-luxe group-hover:origin-left group-hover:scale-x-100" />
                  </a>
                  {/* Opens on hover and on keyboard focus (focus-within), no JS. */}
                  <div className="invisible absolute left-1/2 top-full -translate-x-1/2 pt-4 opacity-0 transition-[opacity,visibility] duration-300 group-hover/menu:visible group-hover/menu:opacity-100 group-focus-within/menu:visible group-focus-within/menu:opacity-100">
                    <ul className="min-w-[230px] border border-line bg-bg py-3 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.3)]">
                      {pages.map((p) => (
                        <li key={p.slug}>
                          <Link
                            href={p.href}
                            className="block px-6 py-2.5 text-[12px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-accent-ink focus-visible:text-accent-ink"
                          >
                            {p.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <a key={l.href} href={base + l.href} className="group relative py-2 uppercase">
                  {l.label}
                  <span className="absolute inset-x-0 bottom-0 h-px origin-right scale-x-0 bg-accent transition-transform duration-500 ease-luxe group-hover:origin-left group-hover:scale-x-100" />
                </a>
              ),
            )}
          </nav>

          <div className={cn("relative z-10 flex items-center gap-3", open && "text-cream")}>
            <ThemeToggle />
            <CartButton />
            <button
              type="button"
              onClick={() => toggle(!open)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className="grid size-11 place-items-center lg:hidden"
            >
              <span className="relative block h-3 w-6">
                <span
                  className={cn(
                    "absolute left-0 top-0 h-px w-6 bg-current transition-transform duration-500 ease-luxe",
                    open && "translate-y-1.5 rotate-45",
                  )}
                />
                <span
                  className={cn(
                    "absolute bottom-0 left-0 h-px w-6 bg-current transition-transform duration-500 ease-luxe",
                    open && "-translate-y-1.5 -rotate-45",
                  )}
                />
              </span>
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
            transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-0 z-40 flex flex-col bg-night text-cream lg:hidden"
          >
            <nav
              aria-label="Mobile"
              className="container-luxe flex flex-1 flex-col justify-center gap-2 pt-24"
            >
              {navLinks.map((l, i) => (
                <div key={l.href} className="overflow-hidden">
                  <motion.a
                    href={base + l.href}
                    onClick={() => toggle(false)}
                    initial={{ y: "100%" }}
                    animate={{ y: "0%" }}
                    exit={{ y: "100%" }}
                    transition={{ duration: 0.7, delay: 0.25 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                    className="flex items-baseline gap-4 py-1 font-display text-[52px] leading-tight"
                  >
                    <span className="font-sans text-xs tracking-[0.2em] text-citrus">0{i + 1}</span>
                    {l.label}
                  </motion.a>
                  {l.href === "#services" && pages.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1, transition: { delay: 0.55 } }}
                      exit={{ opacity: 0 }}
                      className="flex flex-wrap gap-x-5 gap-y-2 pb-3 pl-9 text-[12px] uppercase tracking-[0.18em] text-cream/70"
                    >
                      {pages.map((p) => (
                        <Link key={p.slug} href={p.href} onClick={() => toggle(false)} className="py-1 hover:text-citrus">
                          {p.label}
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </div>
              ))}
            </nav>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.6 } }}
              exit={{ opacity: 0 }}
              className="container-luxe flex items-center justify-between border-t border-white/10 py-8"
            >
              <button
                type="button"
                onClick={() => {
                  toggle(false);
                  setCartOpen(true);
                }}
                className="bg-accent px-6 py-4 text-xs font-semibold tracking-[0.22em] text-on-accent"
              >
                VIEW CART
              </button>
              <div className="flex gap-2">
                <a
                  href={instagram}
                  target="_blank"
                  rel="noopener"
                  aria-label="Instagram"
                  className="grid size-11 place-items-center"
                >
                  <InstagramIcon className="size-5" />
                </a>
                <a
                  href={tiktok}
                  target="_blank"
                  rel="noopener"
                  aria-label="TikTok"
                  className="grid size-11 place-items-center"
                >
                  <TikTokIcon className="size-5" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
