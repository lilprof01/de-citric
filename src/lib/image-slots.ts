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

/** Before/after pairs in the Results section: keys result-1-before .. result-6-after. */
export const RESULT_PAIRS = 6;
export const RESULT_SIDES = ["before", "after"] as const;
export type ResultSide = (typeof RESULT_SIDES)[number];

export const resultKey = (n: number, side: ResultSide) => `result-${n}-${side}`;

export const resultSlotMeta = (n: number, side: ResultSide): SlotMeta => ({
  title: `Result ${n}, ${side}`,
  where:
    side === "before"
      ? "Results section, left of the slider. Take the after photo from the same angle and distance."
      : "Results section, right of the slider. Same angle and distance as the before photo.",
  aspect: "4 / 5",
  altEditable: true,
});

export const ALT_MAX = 150;
