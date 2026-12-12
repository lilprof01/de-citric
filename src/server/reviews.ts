import "server-only";
import { z } from "zod";
import { REVIEW_AUTHOR_MAX, REVIEW_BODY_MAX, REVIEW_BODY_MIN } from "@/lib/reviews";
import { getPriceList } from "@/server/content";
import { getDb } from "@/server/db";

/** What a client can send from /review. The service must be one the site shows. */
export const publicReviewSchema = z.object({
  author: z
    .string()
    .trim()
    .min(1, "Please add your first name.")
    .max(REVIEW_AUTHOR_MAX, `Your name: at most ${REVIEW_AUTHOR_MAX} characters.`),
  service: z.string().trim().min(1, "Please choose a service.").max(100),
  rating: z.coerce
    .number({ message: "Please pick a star rating." })
    .int("Please pick a star rating.")
    .min(1, "Please pick a star rating.")
    .max(5, "Please pick a star rating."),
  body: z
    .string()
    .trim()
    .min(REVIEW_BODY_MIN, `Your review: at least ${REVIEW_BODY_MIN} characters.`)
    .max(REVIEW_BODY_MAX, `Your review: at most ${REVIEW_BODY_MAX} characters.`),
});

/** Per IP (hashed). A real client leaves one review; a couple of retries are fine. */
const RATE_LIMITS = [
  { windowMs: 60 * 60 * 1000, max: 3 },
  { windowMs: 24 * 60 * 60 * 1000, max: 6 },
];

export async function isReviewRateLimited(ipHash: string): Promise<boolean> {
  const db = getDb();
  const counts = await Promise.all(
    RATE_LIMITS.map(({ windowMs }) =>
      db.review.count({ where: { ipHash, createdAt: { gte: new Date(Date.now() - windowMs) } } }),
    ),
  );
  return counts.some((n, i) => n >= RATE_LIMITS[i].max);
}

/** Visible product names, for the form's dropdown and to check what was sent. */
export async function reviewServiceNames(): Promise<string[]> {
  return [...new Set((await getPriceList()).map((p) => p.name))];
}

/** Saved as PENDING: never shown until she approves it. */
export async function saveCustomerReview(
  input: z.output<typeof publicReviewSchema>,
  ipHash: string,
): Promise<string> {
  const row = await getDb().review.create({
    data: { ...input, source: "CUSTOMER", status: "PENDING", ipHash },
    select: { id: true },
  });
  return row.id;
}
