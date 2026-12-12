"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";
import { WhatsAppIcon } from "@/components/icons";
import { useCart } from "@/components/cart/cart-provider";
import { whatsappLink } from "@/lib/utils";

export function FloatingWhatsApp({ whatsapp }: { whatsapp: string }) {
  const { scrollY } = useScroll();
  const [show, setShow] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setShow(y > 500));
  // The cart bar takes the bottom of the screen while the cart has items.
  const { count } = useCart();

  return (
    <AnimatePresence>
      {show && count === 0 && (
        <motion.a
          href={whatsappLink(whatsapp)}
          target="_blank"
          rel="noopener"
          aria-label="Chat on WhatsApp"
          initial={{ opacity: 0, scale: 0.6, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.6, y: 20 }}
          transition={{ type: "spring", stiffness: 300, damping: 22 }}
          className="fixed bottom-5 right-5 z-40 grid size-14 place-items-center rounded-full bg-accent text-on-accent shadow-[0_10px_30px_rgba(0,0,0,0.25)] lg:hidden"
        >
          <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-25" />
          <WhatsAppIcon className="relative size-6" />
        </motion.a>
      )}
    </AnimatePresence>
  );
}
