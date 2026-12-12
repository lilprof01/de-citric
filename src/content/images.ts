/**
 * Image slot registry. Every image on the public site has a stable key with a
 * bundled default photo in `public/images/defaults/`. The back office will store
 * her uploads as optional overrides per key (ImageSlot table); removing an upload
 * reverts the slot to the default here. Never delete a default.
 *
 * The gallery is a fixed set of slots (gallery-1 to gallery-9) because the pinned
 * horizontal scroll is tuned for that count.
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

  "gallery-1": d("lash-c.jpg", "Lash extension application close-up"),
  "gallery-2": d("hero-b.jpg", "Glowing portrait with defined lashes"),
  "gallery-3": d("brow-b.jpg", "Side profile with sculpted brows"),
  "gallery-4": d("nail-a.jpg", "Manicure in progress"),
  "gallery-5": d("eye-b.jpg", "Closed eye with full lash set"),
  "gallery-6": d("hair-a.jpg", "Textured braids detail"),
  "gallery-7": d("makeup-a.jpg", "Model during a beauty session"),
  "gallery-8": d("pedi-b.jpg", "Pedicure polish detail"),
  "gallery-9": d("hero-c.jpg", "Portrait with natural brows"),
} satisfies Record<string, ImageDefault>;

export type ImageKey = keyof typeof imageDefaults;

export const imageKeys = Object.keys(imageDefaults) as ImageKey[];

export function defaultImage(key: ImageKey): ImageDefault {
  return imageDefaults[key];
}
