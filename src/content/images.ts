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
  hero: d("hero-a.jpg", "Portrait of a woman with full lashes and defined brows"),
  "story-1": d("makeup-b.jpg", "Make-up artist applying eye make-up"),
  "story-2": d("lash-b.jpg", "Lash extensions being applied"),

  // Placeholder photos until the product shots arrive (step 4/6).
  "category:soaps": d("lash-d.jpg", ""),
  "category:face": d("brow-a.jpg", ""),
  "category:body": d("pedi-a.jpg", ""),
  "category:lips": d("eye-a.jpg", ""),
  "category:hair": d("hair-b.jpg", ""),
  "category:sets": d("nail-b.jpg", ""),
} satisfies Record<string, ImageDefault>;

export type ImageKey = keyof typeof imageDefaults;

export const imageKeys = Object.keys(imageDefaults) as ImageKey[];

export function defaultImage(key: ImageKey): ImageDefault {
  return imageDefaults[key];
}
