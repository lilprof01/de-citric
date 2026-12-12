"use client";

import { SlotImage } from "@/components/slot-image";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect } from "react";
import { useLenis } from "lenis/react";

export type LightboxImage = { src: string; alt: string; label?: string; fallback?: string };

export function Lightbox({
  images,
  index,
  onChange,
  onClose,
}: {
  images: LightboxImage[];
  index: number | null;
  onChange: (i: number) => void;
  onClose: () => void;
}) {
  const lenis = useLenis();
  const open = index !== null;

  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onChange((index + 1) % images.length);
      if (e.key === "ArrowLeft") onChange((index - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lenis?.start();
    };
  }, [open, index, images.length, onChange, onClose, lenis]);

  const img = open ? images[index] : null;

  return (
    <AnimatePresence>
      {open && img && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Image viewer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-night/95 p-4 text-cream backdrop-blur-sm sm:p-10"
          onClick={onClose}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={img.src}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-[78vh] w-full max-w-5xl"
              onClick={(e) => e.stopPropagation()}
            >
              <SlotImage src={img.src} fallback={img.fallback} alt={img.alt} fill sizes="90vw" quality={85} className="object-contain" />
            </motion.div>
          </AnimatePresence>
          {images.length > 1 && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[12px] tracking-[0.25em]">
              {String(index + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}
              {img.label ? ` · ${img.label.toUpperCase()}` : ""}
            </div>
          )}
          <button type="button" aria-label="Close" onClick={onClose} className="absolute right-4 top-4 grid size-12 place-items-center rounded-full border border-white/20 hover:border-accent hover:text-accent">
            <X className="size-5" />
          </button>
          {images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange((index - 1 + images.length) % images.length);
                }}
                className="absolute left-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full border border-white/20 hover:border-accent hover:text-accent sm:left-6"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange((index + 1) % images.length);
                }}
                className="absolute right-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full border border-white/20 hover:border-accent hover:text-accent sm:right-6"
              >
                <ChevronRight className="size-5" />
              </button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
