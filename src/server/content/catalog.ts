import "server-only";
import { cacheTag } from "next/cache";
import {
  categories as siteCategories,
  priceList as sitePriceList,
  reviews as siteReviews,
  type Category,
  type PriceItem,
  type Review,
} from "@/content/site";
import { deliveryUrl } from "@/lib/media";
import { getDb } from "@/server/db";
import { contentTags, readOrFallback } from "./cache";

/**
 * Public lists. Only visible / approved rows leave the server, so hidden prices and
 * pending customer reviews never reach the browser.
 */

/** Category rows without the image: that comes from ImageSlot `category:<slug>` (see index.ts). */
export type CategoryRow = Omit<Category, "image">;

export async function getCategoryRows(): Promise<CategoryRow[]> {
  "use cache";
  cacheTag(contentTags.categories);

  return readOrFallback(
    "categories",
    () =>
      getDb().category.findMany({
        where: { visible: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          slug: true,
          name: true,
          tagline: true,
          description: true,
          showPrice: true,
          visible: true,
          sortOrder: true,
        },
      }),
    // `image` rides along; getSiteContent() replaces it from the image slots.
    () => siteCategories.filter((c) => c.visible),
  );
}

/** Visible products in visible categories. */
export async function getPriceList(): Promise<PriceItem[]> {
  "use cache";
  cacheTag(contentTags.prices);
  // A hidden category hides its products, so this list also follows category edits.
  cacheTag(contentTags.categories);

  return readOrFallback(
    "prices",
    async () => {
      const rows = await getDb().priceItem.findMany({
        where: { visible: true, category: { visible: true } },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      });
      return rows.map((r) => ({
        id: r.id,
        categoryId: r.categoryId,
        name: r.name,
        note: r.note ?? undefined,
        pricing: r.pricing,
        priceKobo: r.priceKobo,
        priceMaxKobo: r.priceMaxKobo ?? undefined,
        showPrice: r.showPrice,
        visible: r.visible,
        bookable: r.bookable,
        sortOrder: r.sortOrder,
      }));
    },
    () => {
      const shown = new Set(siteCategories.filter((c) => c.visible).map((c) => c.id));
      return sitePriceList.filter((p) => p.visible && shown.has(p.categoryId));
    },
  );
}

export async function getReviews(): Promise<Review[]> {
  "use cache";
  cacheTag(contentTags.reviews);

  return readOrFallback(
    "reviews",
    async () => {
      const rows = await getDb().review.findMany({
        where: { status: "APPROVED" },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          author: true,
          service: true,
          body: true,
          rating: true,
          image: { select: { url: true, width: true, height: true } },
        },
      });
      return rows.map(({ image, ...r }) => ({
        ...r,
        service: r.service ?? "",
        visible: true,
        ...(image && { image: { src: deliveryUrl(image.url), width: image.width, height: image.height } }),
      }));
    },
    () => siteReviews.filter((r) => r.visible),
  );
}
