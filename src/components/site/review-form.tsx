"use client";

import { Star } from "lucide-react";
import { useActionState, useState } from "react";
import { submitReview, type ReviewFormState, type ReviewValues } from "@/app/actions/review";
import { REVIEW_AUTHOR_MAX, REVIEW_BODY_MAX, REVIEW_BODY_MIN, REVIEW_HONEYPOT } from "@/lib/reviews";
import { cn } from "@/lib/utils";

const field =
  "h-12 w-full border border-line bg-bg px-4 text-[16px] outline-none transition-colors placeholder:text-muted/70 focus:border-accent";

/**
 * Public review form. A real form action, so it also works if sent before the page has
 * hydrated (no GET fallback putting the review in the URL). After an error the fields remount
 * with what the client typed.
 */
export function ReviewForm({ services }: { services: string[] }) {
  const [state, formAction, pending] = useActionState<ReviewFormState, FormData>(submitReview, {});

  if (state.sent) {
    return (
      <p role="status" className="border-y border-line py-10 text-center font-display text-[26px] leading-snug">
        Thank you! We&apos;ve got your review. It will appear on the site once we&apos;ve had a look.
      </p>
    );
  }

  return (
    <form noValidate action={formAction} className="relative flex flex-col gap-6">
      <Fields
        key={state.attempt ?? 0}
        services={services}
        values={state.values}
        error={state.error}
        pending={pending}
      />
    </form>
  );
}

function Fields({
  services,
  values,
  error,
  pending,
}: {
  services: string[];
  values?: ReviewValues;
  error?: string;
  pending: boolean;
}) {
  const [rating, setRating] = useState(Number(values?.rating) || 0);
  const [hover, setHover] = useState(0);
  const service = values?.service && services.includes(values.service) ? values.service : "";

  return (
    <>
      <label className="flex flex-col gap-2">
        <span className="text-[14px]">Your first name</span>
        <input
          name="author"
          required
          maxLength={REVIEW_AUTHOR_MAX}
          autoComplete="given-name"
          defaultValue={values?.author}
          className={field}
        />
      </label>

      <label className="flex flex-col gap-2">
        <span className="text-[14px]">Product</span>
        <select name="service" required defaultValue={service} className={field}>
          <option value="" disabled>
            Choose a product
          </option>
          {services.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[14px]">Your rating</legend>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer p-1" onMouseEnter={() => setHover(n)}>
              <input
                type="radio"
                name="rating"
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
                className="peer sr-only"
              />
              <Star
                aria-hidden
                className={cn(
                  "size-8 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
                  n <= (hover || rating) ? "fill-accent text-accent" : "text-muted/50",
                )}
              />
              <span className="sr-only">
                {n} {n === 1 ? "star" : "stars"}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-2">
        <span className="text-[14px]">Your review</span>
        <textarea
          name="body"
          required
          minLength={REVIEW_BODY_MIN}
          maxLength={REVIEW_BODY_MAX}
          rows={5}
          defaultValue={values?.body}
          className={cn(field, "h-auto py-3")}
        />
        <span className="text-[13px] text-muted">
          {REVIEW_BODY_MIN} to {REVIEW_BODY_MAX} characters
        </span>
      </label>

      {/* Honeypot: off-screen and skipped by keyboard and screen readers. */}
      <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name={REVIEW_HONEYPOT} tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      {error && (
        <p role="alert" className="text-[15px] text-red-700 dark:text-red-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-14 items-center justify-center bg-accent px-8 text-[12px] font-semibold tracking-[0.22em] text-on-accent transition-colors duration-300 hover:bg-ink hover:text-bg disabled:opacity-60 sm:self-start"
      >
        {pending ? "SENDING…" : "SEND REVIEW"}
      </button>
    </>
  );
}
