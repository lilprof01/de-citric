"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { REVIEW_AUTHOR_MAX, REVIEW_BODY_MAX, REVIEW_SERVICE_MAX } from "@/lib/reviews";
import { logActivity } from "@/server/activity";
import {
  checkbox,
  fields,
  firstIssue,
  idSchema,
  optionalText,
  reorder,
  SAVE_FAILED,
  text,
  type EditorState,
} from "@/server/admin/content";
import { MANAGERS, requireRole } from "@/server/auth/session";
import { contentTags } from "@/server/content";
import { getDb } from "@/server/db";
import { removeIfUnused, upsertAsset, verifyUpload } from "@/server/media/assets";
import { signUpload, type UploadSignature } from "@/server/media/cloudinary";

const PATH = "/admin/reviews";
const GONE = "That review no longer exists. Reload the page.";

const reviewSchema = z.object({
  author: text("Name", REVIEW_AUTHOR_MAX),
  service: optionalText(REVIEW_SERVICE_MAX),
  /** "" = no stars (allowed only with a photo). */
  rating: z
    .string()
    .regex(/^[0-5]?$/, "Pick a star rating.")
    .transform((v) => Number(v || 0)),
  body: z.string().trim().max(REVIEW_BODY_MAX, `Review text: at most ${REVIEW_BODY_MAX} characters.`),
});

type ReviewData = z.output<typeof reviewSchema>;

/** A review needs words and stars, unless it is an image review (then both are optional). */
function contentIssue(data: ReviewData, hasImage: boolean): string | null {
  if (hasImage) return null;
  if (!data.body) return "Add the review text, or a photo of the review.";
  if (data.rating < 1) return "Pick a star rating, or add a photo of the review.";
  return null;
}

function parse(formData: FormData) {
  return reviewSchema.safeParse(fields(formData, ["author", "service", "rating", "body"] as const));
}

function saved() {
  updateTag(contentTags.reviews);
  refresh();
}

async function nextSortOrder() {
  const last = await getDb().review.aggregate({ where: { status: "APPROVED" }, _max: { sortOrder: true } });
  return (last._max.sortOrder ?? 0) + 1;
}

export async function signReviewUpload(): Promise<
  { error: string; upload?: never } | { upload: UploadSignature; error?: never }
> {
  await requireRole(MANAGERS, PATH);
  const upload = signUpload();
  if (!upload) return { error: "Photo uploads aren't set up yet (Cloudinary keys missing)." };
  return { upload };
}

/** Her own review (typed in, or a screenshot). Goes straight onto the site. */
export async function createReview(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const parsed = parse(formData);
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const publicId = formData.get("publicId");
  const hasImage = typeof publicId === "string" && publicId.length > 0;
  const issue = contentIssue(parsed.data, hasImage);
  if (issue) return { error: issue };

  try {
    let upload = null;
    if (hasImage) {
      const verified = await verifyUpload(publicId);
      if (!verified.upload) return { error: verified.error };
      upload = verified.upload;
    }
    const sortOrder = await nextSortOrder();
    const db = getDb();
    const review = await db.$transaction(async (tx) => {
      const asset = upload ? await upsertAsset(tx, upload, me.id) : null;
      return tx.review.create({
        data: {
          ...parsed.data,
          source: "ADMIN",
          status: "APPROVED",
          sortOrder,
          imageAssetId: asset?.id ?? null,
          moderatedById: me.id,
          moderatedAt: new Date(),
        },
        select: { id: true },
      });
    });
    await logActivity({
      userId: me.id,
      action: "review.create",
      entity: "Review",
      entityId: review.id,
      details: { author: parsed.data.author, image: hasImage },
    });
  } catch (error) {
    console.error("[reviews] create failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  return { success: "Added. It's on the site now." };
}

/** Edit text, stars and photo. A new photo or "remove photo" deletes the old file when unused. */
export async function updateReview(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return { error: GONE };
  const parsed = parse(formData);
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const publicId = formData.get("publicId");
  const newImage = typeof publicId === "string" && publicId.length > 0;
  const removeImage = !newImage && checkbox(formData, "removeImage");

  let oldAssetId: string | null = null;
  try {
    const db = getDb();
    const before = await db.review.findUnique({ where: { id: id.data }, select: { imageAssetId: true } });
    if (!before) return { error: GONE };
    const hasImage = newImage || (!!before.imageAssetId && !removeImage);
    const issue = contentIssue(parsed.data, hasImage);
    if (issue) return { error: issue };

    let upload = null;
    if (newImage) {
      const verified = await verifyUpload(publicId);
      if (!verified.upload) return { error: verified.error };
      upload = verified.upload;
    }
    await db.$transaction(async (tx) => {
      const asset = upload ? await upsertAsset(tx, upload, me.id) : null;
      const imageAssetId = asset ? asset.id : removeImage ? null : before.imageAssetId;
      await tx.review.update({ where: { id: id.data }, data: { ...parsed.data, imageAssetId } });
      if (before.imageAssetId && before.imageAssetId !== imageAssetId) oldAssetId = before.imageAssetId;
    });
    await logActivity({
      userId: me.id,
      action: "review.update",
      entity: "Review",
      entityId: id.data,
      details: { author: parsed.data.author, rating: parsed.data.rating, newImage, removeImage },
    });
  } catch (error) {
    console.error("[reviews] update failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  await removeIfUnused(oldAssetId);
  return { success: "Saved." };
}

/** Approve (show on the site, added at the end of the list) or hide. */
export async function setReviewStatus(reviewId: string, status: "APPROVED" | "REJECTED"): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const id = idSchema.safeParse(reviewId);
  if (!id.success || (status !== "APPROVED" && status !== "REJECTED")) return { error: GONE };

  try {
    const db = getDb();
    const before = await db.review.findUnique({ where: { id: id.data }, select: { status: true, author: true } });
    if (!before) return { error: GONE };
    if (before.status === status) return {};
    await db.review.update({
      where: { id: id.data },
      data: {
        status,
        moderatedById: me.id,
        moderatedAt: new Date(),
        ...(status === "APPROVED" && { sortOrder: await nextSortOrder() }),
      },
    });
    await logActivity({
      userId: me.id,
      action: status === "APPROVED" ? "review.approve" : "review.hide",
      entity: "Review",
      entityId: id.data,
      details: { author: before.author, from: before.status, to: status },
    });
  } catch (error) {
    console.error("[reviews] status failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  return {};
}

export async function deleteReview(reviewId: string): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const id = idSchema.safeParse(reviewId);
  if (!id.success) return { error: GONE };

  let assetId: string | null = null;
  try {
    const review = await getDb().review.delete({ where: { id: id.data } });
    assetId = review.imageAssetId;
    await logActivity({
      userId: me.id,
      action: "review.delete",
      entity: "Review",
      entityId: id.data,
      details: { author: review.author, status: review.status, source: review.source },
    });
  } catch (error) {
    console.error("[reviews] delete failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  await removeIfUnused(assetId);
  return {};
}

/** Order on the site, among approved reviews only. */
export async function moveReview(reviewId: string, direction: "up" | "down"): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const id = idSchema.safeParse(reviewId);
  if (!id.success || (direction !== "up" && direction !== "down")) return { error: "That move isn't valid." };

  try {
    const db = getDb();
    const rows = await db.review.findMany({
      where: { status: "APPROVED" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, sortOrder: true },
    });
    const changes = reorder(rows, id.data, direction);
    if (changes.length === 0) return {};
    await db.$transaction(changes.map((c) => db.review.update({ where: { id: c.id }, data: { sortOrder: c.sortOrder } })));
    await logActivity({ userId: me.id, action: "review.move", entity: "Review", entityId: id.data, details: { direction } });
  } catch (error) {
    console.error("[reviews] move failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  return {};
}
