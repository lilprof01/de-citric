/**
 * What the back office says about each fixed image slot (keys: src/content/images.ts).
 * `aspect` and `position` match how the site crops the photo (object-cover), on phones,
 * so her preview shows what gets cut off. Category slots are built per Category row.
 */

export type SlotMeta = {
  title: string;
  where: string;
  /** CSS aspect-ratio of the preview. */
  aspect: string;
  /** CSS object-position, when the site uses one. */
  position?: string;
  /** Alt text is read out / shown (false = decorative, alt=""). */
  altEditable: boolean;
};

export const mainSlots = {
  hero: {
    title: "Main photo",
    where: "Top of the home page, next to the headline.",
    aspect: "3 / 4",
    position: "50% 30%",
    altEditable: true,
  },
  "story-1": { title: "Story, large photo", where: "“Our story” section.", aspect: "4 / 5", altEditable: true },
  "story-2": { title: "Story, small photo", where: "“Our story” section, overlapping the large one.", aspect: "1 / 1", altEditable: true },
} satisfies Record<string, SlotMeta>;

export const categorySlotMeta: Omit<SlotMeta, "title"> = {
  where: "Photo on the category card in the shop.",
  aspect: "1 / 1",
  altEditable: false,
};

export const GALLERY_SLOTS = 9;

export const gallerySlotMeta = (n: number): SlotMeta => ({
  title: `Gallery ${n}`,
  where: "The gallery strip. Tap opens it full size.",
  aspect: "15 / 22",
  altEditable: true,
});

export const ALT_MAX = 150;
export const LABEL_MAX = 24;
