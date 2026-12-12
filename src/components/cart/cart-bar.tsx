"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { quote } from "@/lib/booking";
import { formatNaira } from "@/lib/utils";
import { useCart } from "./cart-provider";

/** Phones only: sticky bar once the cart has items (the header icon covers larger screens). */
export function CartBar() {
  const { lines, count, open, setOpen } = useCart();
  const q = quote(lines);
  const show = count > 0 && !open;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          role="region"
          aria-label="Cart"
          initial={{ y: "120%" }}
          animate={{ y: 0 }}
          exit={{ y: "120%" }}
          transition={{ type: "spring", stiffness: 320, damping: 32 }}
          className="fixed inset-x-3 bottom-3 z-[45] mx-auto flex max-w-[620px] items-center gap-3 rounded-card border border-white/10 bg-night p-2 pl-4 text-cream shadow-[0_18px_50px_rgba(0,0,0,0.35)] md:hidden"
        >
          <ShoppingBag className="size-5 shrink-0 text-citrus" aria-hidden />
          <div className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="text-[14px] font-medium">
              {count} item{count === 1 ? "" : "s"} in your cart
            </span>
            {q.hasPrice && (
              <span className="truncate text-[12px] text-cream/65">
                {q.isMinimum ? "from " : ""}
                {formatNaira(q.totalKobo)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-12 shrink-0 items-center gap-2 bg-accent px-5 text-[12px] font-semibold tracking-[0.22em] text-on-accent transition-colors duration-300 hover:bg-cream"
          >
            VIEW CART <ArrowRight className="size-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
