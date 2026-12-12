"use client";

import Image from "next/image";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Lightbox } from "@/components/lightbox";

/** An image review's screenshot inside a review card. Tap to see it full size. */
export function ReviewImage({
  src,
  author,
  service,
  hiddenCopy,
}: {
  src: string;
  author: string;
  service: string;
  /** The marquee's second copy: not focusable, the first copy is. */
  hiddenCopy: boolean;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const alt = `Review from ${author}${service ? ` (${service})` : ""}`;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(0)}
        tabIndex={hiddenCopy ? -1 : undefined}
        aria-label={`Enlarge ${alt.charAt(0).toLowerCase()}${alt.slice(1)}`}
        className="relative h-[280px] w-full cursor-zoom-in overflow-hidden bg-surface-2"
      >
        <Image src={src} alt={alt} fill sizes="400px" className="object-contain" />
      </button>
      {/* Portal: the marquee is transformed, which would trap a fixed overlay inside the card. */}
      {open !== null &&
        createPortal(
          <Lightbox images={[{ src, alt }]} index={open} onChange={setOpen} onClose={() => setOpen(null)} />,
          document.body,
        )}
    </>
  );
}
