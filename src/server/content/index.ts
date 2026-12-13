import "server-only";
import { newCategoryPhoto, type ImageKey } from "@/content/images";
import type { SiteContent } from "@/content/site";
import { hhmm, hoursSummary } from "@/lib/hours";
import { getCategoryRows, getPriceList, getReviews } from "./catalog";
import { getImages } from "./images";
import { getOpeningHours, getSettings } from "./settings";

export { contentTags } from "./cache";
export { getImages } from "./images";
export { getOpeningHours, getSettings } from "./settings";
export { getCategoryRows, getPriceList, getReviews } from "./catalog";
export { getContentUpdatedAt, getReviewQuotes, type ReviewQuote } from "./seo";

/** Business info with display hours derived from the weekly OpeningHours rows. */
export async function getBusiness(): Promise<SiteContent["business"]> {
  const [{ business }, openingHours] = await Promise.all([getSettings(), getOpeningHours()]);
  const firstOpen = openingHours.find((d) => !d.closed);
  return {
    ...business,
    hours: hoursSummary(openingHours),
    opens: firstOpen ? hhmm(firstOpen.opensMin) : "",
    closes: firstOpen ? hhmm(firstOpen.closesMin) : "",
  };
}

/** Order rules plus the weekly pickup hours. */
export async function getBookingSettings(): Promise<SiteContent["booking"]> {
  const [{ booking }, week] = await Promise.all([getSettings(), getOpeningHours()]);
  return { ...booking, week };
}

/**
 * Everything the public pages show that the back office edits. Each part is its own
 * cached read (see cache.ts); this only stitches them together, so it is cheap to call
 * from the page, its metadata and the text routes alike.
 */
export async function getSiteContent(): Promise<SiteContent> {
  const [settings, business, openingHours, categoryRows, priceList, reviews, media] = await Promise.all([
    getSettings(),
    getBusiness(),
    getOpeningHours(),
    getCategoryRows(),
    getPriceList(),
    getReviews(),
    getImages(),
  ]);

  const categories = categoryRows.map((c) => {
    const upload = media.categoryUploads[c.slug];
    if (upload) return { ...c, image: upload.src, imageFallback: upload.fallback };
    // A category added in the back office has no bundled default: it shows the stand-in photo.
    const image = media.images[`category:${c.slug}` as ImageKey] ?? newCategoryPhoto;
    return { ...c, image: image.src };
  });

  return {
    business,
    openingHours,
    payment: settings.payment,
    booking: { ...settings.booking, week: openingHours },
    categories,
    priceList,
    reviews,
    results: media.results,
    images: media.images,
  };
}
