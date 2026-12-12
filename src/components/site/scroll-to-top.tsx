"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useLenis } from "lenis/react";
import { useState } from "react";
import { ArrowUp } from "lucide-react";

/** Desktop-only "back to top" button; mobile has the floating WhatsApp button in this spot. */
export function ScrollToTop() {
  const { scrollY } = useScroll();
  const [show, setShow] = useState(false);
  const lenis = useLenis();
  useMotionValueEvent(scrollY, "change", (y) => setShow(y > 900));

  const toTop = () => {
    if (lenis) lenis.scrollTo(0, { duration: 1.4 });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          type="button"
          onClick={toTop}
          aria-label="Back to top"
          initial={{ opacity: 0, scale: 0.6, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.6, y: 20 }}
          transition={{ type: "spring", stiffness: 300, damping: 22 }}
          className="group fixed bottom-8 right-8 z-40 hidden size-14 place-items-center rounded-full border border-line bg-bg/90 text-ink shadow-[0_10px_30px_rgba(0,0,0,0.12)] backdrop-blur transition-colors duration-300 hover:border-accent hover:bg-accent hover:text-on-accent lg:grid"
        >
          <ArrowUp className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5" aria-hidden />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
