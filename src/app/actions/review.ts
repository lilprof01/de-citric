"use server";

import { after } from "next/server";
import { REVIEW_HONEYPOT } from "@/lib/reviews";
import { clientIpHash } from "@/server/auth/lockout";
import { notifyNewReview } from "@/server/mail/notify";
import { requestOrigin } from "@/server/request-origin";
import { isReviewRateLimited, publicReviewSchema, reviewServiceNames, saveCustomerReview } from "@/server/reviews";

export type ReviewValues = { author: string; service: string; rating: string; body: string };

/** `values` + `attempt` let the form come back filled in after an error (it remounts per attempt). */
export type ReviewFormState = { sent?: boolean; error?: string; values?: ReviewValues; attempt?: number };

const FAILED = "Something went wrong. Please try again later, or send it to us on WhatsApp.";

/**
 * The public "leave a review" form. Saves a PENDING review; nothing reaches the site until
 * she approves it on /admin/reviews, so no cache tag changes here.
 */
export async function submitReview(prev: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  // Bot filled the hidden field: look successful, save nothing.
  const trap = formData.get(REVIEW_HONEYPOT);
  if (typeof trap === "string" && trap.length > 0) return { sent: true };

  const str = (name: string) => {
    const v = formData.get(name);
    return typeof v === "string" ? v : "";
  };
  const values: ReviewValues = {
    author: str("author").slice(0, 100),
    service: str("service").slice(0, 100),
    rating: str("rating").slice(0, 1),
    body: str("body").slice(0, 2000),
  };
  const failed = (error: string): ReviewFormState => ({ error, values, attempt: (prev.attempt ?? 0) + 1 });

  const parsed = publicReviewSchema.safeParse({ ...values, rating: values.rating || undefined });
  if (!parsed.success) return failed(parsed.error.issues[0]?.message ?? FAILED);

  let reviewId: string;
  try {
    if (!(await reviewServiceNames()).includes(parsed.data.service)) return failed("Please choose a product.");
    const ipHash = await clientIpHash();
    if (await isReviewRateLimited(ipHash)) {
      console.warn("[review] rate limited");
      return failed(FAILED);
    }
    reviewId = await saveCustomerReview(parsed.data, ipHash);
  } catch (error) {
    console.error("[review] save failed", error);
    return failed(FAILED);
  }

  // Tell the studio after the response is sent: never slows or breaks the save.
  try {
    const origin = await requestOrigin();
    const id = reviewId;
    after(() => notifyNewReview(id, origin));
  } catch (error) {
    console.error("[review] could not schedule email", error);
  }
  return { sent: true };
}
