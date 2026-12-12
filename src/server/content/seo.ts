import "server-only";
import { cacheTag } from "next/cache";
import { reviews as siteReviews } from "@/content/site";
import { getDb } from "@/server/db";
import { contentTags, readOrFallback } from "./cache";

/** A customer quote for llms.txt. Text reviews only: screenshots say nothing to a crawler. */
export type ReviewQuote = { author: string; service: string; body: string; rating: number };

export const REVIEW_QUOTE_LIMIT = 5;

/**
 * When public content last changed, for the sitemap's lastModified. Tagged with every
 * content tag, so any admin save that changes the site also moves this date.
 * Deletes are not seen (the row is gone); the next edit catches up.
 */
export async function getContentUpdatedAt(): Promise<string> {
  "use cache";
  cacheTag(...Object.values(contentTags));

  return readOrFallback(
    "content updatedAt",
    async () => {
      const db = getDb();
      const latest = { _max: { updatedAt: true } } as const;
      const results = await Promise.all([
        db.businessSettings.aggregate(latest),
        db.openingHours.aggregate(latest),
        db.category.aggregate(latest),
        db.priceItem.aggregate(latest),
        // Pending reviews are not on the site; approving or hiding one updates the row.
        db.review.aggregate({ ...latest, where: { status: { not: "PENDING" } } }),
        db.imageSlot.aggregate(latest),
      ]);
      const times = results.flatMap((r) => (r._max.updatedAt ? [r._max.updatedAt.getTime()] : []));
      return times.length > 0 ? new Date(Math.max(...times)).toISOString() : null;
    },
    () => new Date().toISOString(),
  );
}

/** The newest approved text reviews, newest first. */
export async function getReviewQuotes(): Promise<ReviewQuote[]> {
  "use cache";
  cacheTag(contentTags.reviews);

  return readOrFallback(
    "review quotes",
    async () => {
      const rows = await getDb().review.findMany({
        where: { status: "APPROVED", body: { not: "" } },
        orderBy: { createdAt: "desc" },
        take: REVIEW_QUOTE_LIMIT,
        select: { author: true, service: true, body: true, rating: true },
      });
      return rows.map((r) => ({ ...r, service: r.service ?? "" }));
    },
    () =>
      siteReviews
        .filter((r) => r.visible && r.body)
        .slice(0, REVIEW_QUOTE_LIMIT)
        .map(({ author, service, body, rating }) => ({ author, service, body, rating })),
  );
}
