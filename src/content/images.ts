/**
 * Image slot registry. Every image on the public site has a stable key with a
 * bundled default photo in `public/images/defaults/`. The back office will store
 * her uploads as optional overrides per key (ImageSlot table); removing an upload
 * reverts the slot to the default here. Never delete a default.
 *
 * Before/after result slots (result-N-before/after, src/lib/image-slots.ts) are not here:
 * they have no bundled photo, the site shows a placeholder frame until she uploads one.
 */

export type ImageDefault = {
  src: string;
  /** Default alt text. Empty for purely decorative images. */
  alt: string;
  /** Set only when `src` is her upload: the bundled photo to show if the upload fails to load. */
  fallback?: string;
};

const d = (file: string, alt: string): ImageDefault => ({ src: `/images/defaults/${file}`, alt });

export const imageDefaults = {
  "story-1": d("makeup-b.jpg", "Mayowa Adejare, founder of De-citric"),

  // Stock stand-ins until her own product shots arrive. Free Pexels licence (pexels.com/license),
  // photo ids: soaps 16244100, face 6690236, body 30754235, lips 925802, hair 7795850, sets 14977430.
  "category:soaps": d("category-soaps.jpg", ""),
  "category:face": d("category-face.jpg", ""),
  "category:body": d("category-body.jpg", ""),
  "category:lips": d("category-lips.jpg", ""),
  "category:hair": d("category-hair.jpg", ""),
  "category:sets": d("category-sets.jpg", ""),
} satisfies Record<string, ImageDefault>;

/** Not a slot: what a category added in the back office shows until its photo is uploaded. */
export const newCategoryPhoto = d("hero-a.jpg", "");

export type ImageKey = keyof typeof imageDefaults;

export const imageKeys = Object.keys(imageDefaults) as ImageKey[];

export function defaultImage(key: ImageKey): ImageDefault {
  return imageDefaults[key];
}
