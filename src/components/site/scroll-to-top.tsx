"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useLenis } from "lenis/react";
import { useState } from "react";
import { ArrowUp, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";

const pop = {
  initial: { opacity: 0, scale: 0.6, y: 20 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.6, y: 20 },
  transition: { type: "spring", stiffness: 300, damping: 22 },
} as const;

/**
 * Bottom-right corner button, tablet and up.
 * Cart has items: a floating cart button, always shown (the header hides while scrolling down),
 * so visitors see where their additions went. Otherwise: "back to top" (desktop, after scrolling).
 * Phones use the cart bar and the floating WhatsApp button instead.
 */
export function ScrollToTop() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const lenis = useLenis();
  const { count, open, setOpen } = useCart();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 900));

  const toTop = () => {
    if (lenis) lenis.scrollTo(0, { duration: 1.4 });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const showCart = count > 0 && !open;

  return (
    <AnimatePresence mode="wait">
      {showCart ? (
        <motion.button
          key="cart"
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
          {...pop}
          className="group fixed bottom-8 right-8 z-40 hidden size-16 place-items-center rounded-full bg-accent text-on-accent shadow-[0_14px_36px_rgba(0,0,0,0.22)] transition-colors duration-300 hover:bg-ink hover:text-bg md:grid"
        >
          <ShoppingBag className="size-6" aria-hidden />
          {/* Keyed on count so the badge bumps every time something is added or removed. */}
          <motion.span
            key={count}
            initial={{ scale: 1.5 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 15 }}
            aria-hidden
            className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-citrus px-1.5 text-[12px] font-semibold tabular-nums text-night"
          >
            {count}
          </motion.span>
        </motion.button>
      ) : (
        scrolled && !open && (
          <motion.button
            key="top"
            type="button"
            onClick={toTop}
            aria-label="Back to top"
            {...pop}
            className="group fixed bottom-8 right-8 z-40 hidden size-14 place-items-center rounded-full border border-line bg-bg/90 text-ink shadow-[0_10px_30px_rgba(0,0,0,0.12)] backdrop-blur transition-colors duration-300 hover:border-accent hover:bg-accent hover:text-on-accent lg:grid"
          >
            <ArrowUp className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5" aria-hidden />
          </motion.button>
        )
      )}
    </AnimatePresence>
  );
}
