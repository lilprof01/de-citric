"use client";

import { Check, EyeOff, ImageUp, Star, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import {
  createReview,
  deleteReview,
  moveReview,
  setReviewStatus,
  signReviewUpload,
  updateReview,
} from "@/app/admin/actions/reviews";
import { looksLikeUploadImage, MAX_UPLOAD_BYTES, wrongTypeMessage, MAX_UPLOAD_LABEL, UPLOAD_ACCEPT } from "@/lib/media";
import { REVIEW_AUTHOR_MAX, REVIEW_BODY_MAX, REVIEW_SERVICE_MAX } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import type { EditorState } from "@/server/admin/content";
import { uploadToCloudinary } from "./cloudinary-upload";
import { EditorForm, EditorRow, RowTools } from "./editor";
import { buttonClass, inputClass } from "./styles";
import { Field, FormMessage } from "./ui";

export type ReviewView = {
  id: string;
  author: string;
  service: string;
  body: string;
  rating: number;
  source: "ADMIN" | "CUSTOMER";
  /** Delivery URL of her uploaded photo, if any. */
  image: string | null;
  sent: string;
};

function Stars({ rating }: { rating: number }) {
  if (rating < 1) return null;
  return (
    <span className="inline-flex gap-0.5 text-accent" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: rating }).map((_, i) => (
        <Star key={i} className="size-3.5 fill-current" aria-hidden />
      ))}
    </span>
  );
}

/**
 * Picks a photo, uploads it straight to Cloudinary, and puts its publicId in a hidden field
 * for the form. While it uploads, a hidden required field stops the form being sent.
 */
function PhotoPicker({ current }: { current: string | null }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string>();
  const [uploaded, setUploaded] = useState<{ publicId: string; preview: string } | null>(null);
  const [remove, setRemove] = useState(false);

  async function onFile(file: File | undefined) {
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    setError(undefined);
    if (!looksLikeUploadImage(file)) return setError(wrongTypeMessage(file));
    if (file.size > MAX_UPLOAD_BYTES) return setError(`That photo is over ${MAX_UPLOAD_LABEL}.`);
    setProgress(0);
    try {
      const signed = await signReviewUpload();
      if (!signed.upload) return setError(signed.error);
      const sent = await uploadToCloudinary(file, signed.upload, setProgress);
      if (!sent.publicId) return setError(sent.error);
      if (uploaded) URL.revokeObjectURL(uploaded.preview);
      setUploaded({ publicId: sent.publicId, preview: URL.createObjectURL(file) });
      setRemove(false);
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setProgress(null);
    }
  }

  const shown = uploaded?.preview ?? (remove ? null : current);

  return (
    <div className="flex flex-col gap-3">
      <span className="text-[14px]">Photo of the review (optional)</span>
      <p className="-mt-2 text-[13px] text-muted">
        e.g. a screenshot of the client&apos;s message. With a photo, stars and text are optional.
      </p>
      {shown && (
        <div className="relative h-[220px] w-full max-w-[300px] overflow-hidden border border-line bg-surface-2">
          {uploaded ? (
            // A local preview (blob URL): next/image can't optimise it.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className="size-full object-contain" />
          ) : (
            <Image src={shown} alt="" fill sizes="300px" className="object-contain" />
          )}
        </div>
      )}
      <input type="hidden" name="publicId" value={uploaded?.publicId ?? ""} />
      {progress !== null && (
        <>
          <input
            required
            tabIndex={-1}
            aria-hidden
            value=""
            onChange={() => {}}
            onInvalid={(e) => e.currentTarget.setCustomValidity("Wait for the photo to finish uploading.")}
            className="sr-only"
          />
          <div className="h-1.5 w-full max-w-[300px] bg-surface-2" role="progressbar" aria-valuenow={progress}>
            <div className="h-full bg-accent transition-[width]" style={{ width: `${progress}%` }} />
          </div>
        </>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <input
          ref={fileRef}
          type="file"
          accept={UPLOAD_ACCEPT}
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <button
          type="button"
          disabled={progress !== null}
          onClick={() => fileRef.current?.click()}
          className={cn(buttonClass.quiet, "h-10 px-4")}
        >
          <ImageUp className="size-4" aria-hidden />
          {progress !== null ? `UPLOADING ${progress}%` : shown ? "CHANGE PHOTO" : "ADD PHOTO"}
        </button>
        {uploaded && (
          <button
            type="button"
            onClick={() => {
              URL.revokeObjectURL(uploaded.preview);
              setUploaded(null);
            }}
            className="text-[14px] text-muted underline underline-offset-4 hover:text-ink"
          >
            Undo
          </button>
        )}
        {current && !uploaded && (
          <label className="flex items-center gap-2 text-[14px]">
            <input
              type="checkbox"
              name="removeImage"
              checked={remove}
              onChange={(e) => setRemove(e.target.checked)}
              className="size-4 accent-[var(--accent)]"
            />
            Remove photo
          </label>
        )}
      </div>
      <FormMessage error={error} />
    </div>
  );
}

const SERVICES_LIST = "review-services";

/** Suggestions for the Service field. Render once per page (it's referenced by id). */
export function ServiceSuggestions({ services }: { services: string[] }) {
  return (
    <datalist id={SERVICES_LIST}>
      {services.map((s) => (
        <option key={s} value={s} />
      ))}
    </datalist>
  );
}

function ReviewFields({ review }: { review?: ReviewView }) {
  return (
    <>
      {review && <input type="hidden" name="id" value={review.id} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name">
          <input
            name="author"
            required
            maxLength={REVIEW_AUTHOR_MAX}
            defaultValue={review?.author}
            className={inputClass}
          />
        </Field>
        <Field label="Service" hint="Optional. Pick one or type your own.">
          <input
            name="service"
            list={SERVICES_LIST}
            maxLength={REVIEW_SERVICE_MAX}
            defaultValue={review?.service}
            className={inputClass}
          />
        </Field>
      </div>
      <Field label="Stars">
        <select name="rating" defaultValue={review ? String(review.rating || "") : "5"} className={inputClass}>
          <option value="">No stars (photo reviews only)</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {"★".repeat(n)} ({n})
            </option>
          ))}
        </select>
      </Field>
      <Field label="Review text" hint={`Up to ${REVIEW_BODY_MAX} characters. Optional with a photo.`}>
        <textarea
          name="body"
          rows={4}
          maxLength={REVIEW_BODY_MAX}
          defaultValue={review?.body}
          className={cn(inputClass, "h-auto py-3")}
        />
      </Field>
      <PhotoPicker key={review?.image ?? "none"} current={review?.image ?? null} />
    </>
  );
}

function summary(r: ReviewView) {
  const parts = [r.service, r.image ? "photo" : "", r.rating ? `${r.rating}★` : ""].filter(Boolean);
  return parts.join(" · ");
}

/** Approved reviews, in site order: edit, move, hide, delete. */
export function ApprovedList({ reviews }: { reviews: ReviewView[] }) {
  return (
    <ul className="flex flex-col divide-y divide-line border-y border-line">
      {reviews.map((r, i) => (
        <EditorRow
          key={r.id}
          title={r.author}
          meta={summary(r)}
          tools={
            <div className="flex flex-col gap-3">
              <RowTools
                name={r.author}
                isFirst={i === 0}
                isLast={i === reviews.length - 1}
                onMove={(d) => moveReview(r.id, d)}
              />
              <StatusButtons id={r.id} author={r.author} actions={["hide", "delete"]} />
            </div>
          }
        >
          <EditorForm action={updateReview} submitLabel="SAVE">
            <ReviewFields review={r} />
          </EditorForm>
        </EditorRow>
      ))}
    </ul>
  );
}

type StatusAction = "approve" | "hide" | "delete";

function StatusButtons({ id, actions, author }: { id: string; actions: StatusAction[]; author?: string }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<EditorState>({});
  const run = (fn: () => Promise<EditorState>) =>
    start(async () => {
      setMessage({});
      setMessage(await fn());
    });

  return (
    <div className="flex flex-wrap items-center gap-3">
      {actions.includes("approve") && (
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => setReviewStatus(id, "APPROVED"))}
          className={cn(buttonClass.primary, "h-10 px-4")}
        >
          <Check className="size-4" aria-hidden /> SHOW ON SITE
        </button>
      )}
      {actions.includes("hide") && (
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => setReviewStatus(id, "REJECTED"))}
          className={cn(buttonClass.quiet, "h-10 px-4")}
        >
          <EyeOff className="size-4" aria-hidden /> HIDE
        </button>
      )}
      {actions.includes("delete") && (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (confirm(`Delete the review from ${author ?? "this client"}? This can't be undone.`)) {
              run(() => deleteReview(id));
            }
          }}
          className={cn(buttonClass.danger, "h-10 px-4")}
        >
          <Trash2 className="size-4" aria-hidden /> DELETE
        </button>
      )}
      <FormMessage error={message.error} />
    </div>
  );
}

/** Pending (from the site) or hidden reviews: read in full, then show, hide or delete. */
export function ModerationList({
  reviews,
  kind,
}: {
  reviews: ReviewView[];
  kind: "pending" | "hidden";
}) {
  return (
    <ul className="flex flex-col divide-y divide-line border-y border-line">
      {reviews.map((r) => (
        <li key={r.id} className="flex flex-col gap-3 py-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="text-[16px]">
              {r.author}
              {r.service && <span className="text-muted"> · {r.service}</span>}
            </p>
            <p className="text-[13px] text-muted">
              {r.source === "CUSTOMER" ? "From the website" : "Added by the studio"} · {r.sent}
            </p>
          </div>
          <Stars rating={r.rating} />
          {r.image && (
            <div className="relative h-[180px] w-full max-w-[260px] overflow-hidden border border-line bg-surface-2">
              <Image src={r.image} alt="" fill sizes="260px" className="object-contain" />
            </div>
          )}
          {r.body && <p className="whitespace-pre-line text-[15px] text-muted">&ldquo;{r.body}&rdquo;</p>}
          <StatusButtons
            id={r.id}
            author={r.author}
            actions={kind === "pending" ? ["approve", "hide", "delete"] : ["approve", "delete"]}
          />
        </li>
      ))}
    </ul>
  );
}

export function AddReviewForm() {
  return (
    <EditorForm action={createReview} submitLabel="ADD REVIEW" pendingLabel="ADDING…" resetOnSuccess>
      <ReviewFields />
    </EditorForm>
  );
}
