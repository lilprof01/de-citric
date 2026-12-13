import "server-only";
import { cacheTag } from "next/cache";
import { imageDefaults, imageKeys, newCategoryPhoto, type ImageDefault, type ImageKey } from "@/content/images";
import { resultAlt, type ResultPair } from "@/content/site";
import { RESULT_PAIRS, resultKey, type ResultSide } from "@/lib/image-slots";
import { deliveryUrl } from "@/lib/media";
import { getDb } from "@/server/db";
import { contentTags, readOrFallback } from "./cache";

export type ImagesContent = {
  /** Every slot resolved: her upload if set, else the bundled default. */
  images: Record<ImageKey, ImageDefault>;
  /**
   * Uploaded photos for `category:<slug>` slots, by slug. Includes categories added in the
   * back office, which have no bundled default (they fall back to newCategoryPhoto).
   */
  categoryUploads: Record<string, ImageDefault>;
  /** The fixed before/after pairs result-1..6. A side without an upload has no `src`. */
  results: ResultPair[];
};

type SlotOverride = { src?: string; alt?: string | null };

export const CATEGORY_PREFIX = "category:";

/** The photo a slot shows when nothing is uploaded (new categories get the stand-in photo). */
export function slotDefault(key: string): ImageDefault {
  return imageDefaults[key as ImageKey] ?? newCategoryPhoto;
}

function resolve(overrides: Map<string, SlotOverride>): ImagesContent {
  const images = Object.fromEntries(
    imageKeys.map((key) => {
      const o = overrides.get(key);
      const def = imageDefaults[key];
      const alt = o?.alt ?? def.alt;
      // `fallback` only when an upload is shown, so default slots render exactly as before.
      return [key, o?.src ? { src: o.src, alt, fallback: def.src } : { src: def.src, alt }];
    }),
  ) as Record<ImageKey, ImageDefault>;

  const categoryUploads: Record<string, ImageDefault> = {};
  for (const [key, o] of overrides) {
    if (!key.startsWith(CATEGORY_PREFIX) || !o.src) continue;
    // Category photos are decorative (the name is right next to them), so no alt.
    categoryUploads[key.slice(CATEGORY_PREFIX.length)] = { src: o.src, alt: "", fallback: slotDefault(key).src };
  }

  const side = (n: number, which: ResultSide) => {
    const o = overrides.get(resultKey(n, which));
    return { ...(o?.src ? { src: o.src } : {}), alt: o?.alt ?? resultAlt[which] };
  };
  const results = Array.from({ length: RESULT_PAIRS }, (_, i) => ({
    id: `r${i + 1}`,
    before: side(i + 1, "before"),
    after: side(i + 1, "after"),
  }));

  return { images, categoryUploads, results };
}

/** ImageSlot overrides. No row, or no asset, keeps the default photo from src/content/images.ts. */
export async function getImages(): Promise<ImagesContent> {
  "use cache";
  cacheTag(contentTags.images);

  return readOrFallback(
    "images",
    async () => {
      const rows = await getDb().imageSlot.findMany({
        select: { key: true, alt: true, asset: { select: { url: true } } },
      });
      return resolve(
        new Map(
          rows.map((r) => [r.key, { src: r.asset ? deliveryUrl(r.asset.url) : undefined, alt: r.alt }]),
        ),
      );
    },
    () => resolve(new Map()),
  );
}
