"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

/**
 * next/image for an editable image slot. When `fallback` is set (the slot shows her
 * upload) and the upload fails to load, it swaps to the bundled default photo. Without
 * a fallback it is a plain <Image>, so default slots render exactly as before.
 */
export function SlotImage({ fallback, src, alt, ...props }: ImageProps & { src: string; fallback?: string }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (!fallback) return <Image src={src} alt={alt} {...props} />;
  return (
    <Image
      {...props}
      alt={alt}
      src={failedSrc === src ? fallback : src}
      onError={() => setFailedSrc(src)}
    />
  );
}
