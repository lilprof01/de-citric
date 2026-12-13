"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { ALT_MAX, mainSlots, RESULT_PAIRS } from "@/lib/image-slots";
import { logActivity } from "@/server/activity";
import { fields, firstIssue, SAVE_FAILED, text, type EditorState } from "@/server/admin/content";
import { MANAGERS, requireRole } from "@/server/auth/session";
import { contentTags } from "@/server/content";
import { CATEGORY_PREFIX } from "@/server/content/images";
import { getDb } from "@/server/db";
import { removeIfUnused, upsertAsset, verifyUpload } from "@/server/media/assets";
import { signUpload, type UploadSignature } from "@/server/media/cloudinary";

const PATH = "/admin/images";
const NO_SLOT = "That photo spot no longer exists. Reload the page.";

type SlotKind = "main" | "category" | "result";

/** Fixed keys, or `category:<slug>` for a category that exists (hidden ones included). */
async function slotKind(key: unknown): Promise<SlotKind | null> {
  if (typeof key !== "string" || key.length > 80) return null;
  if (Object.hasOwn(mainSlots, key)) return "main";
  const result = /^result-(\d)-(?:before|after)$/.exec(key);
  if (result) return Number(result[1]) >= 1 && Number(result[1]) <= RESULT_PAIRS ? "result" : null;
  if (key.startsWith(CATEGORY_PREFIX)) {
    const category = await getDb().category.findUnique({
      where: { slug: key.slice(CATEGORY_PREFIX.length) },
      select: { id: true },
    });
    return category ? "category" : null;
  }
  return null;
}

function altEditable(key: string, kind: SlotKind) {
  return kind === "result" || (kind === "main" && mainSlots[key as keyof typeof mainSlots].altEditable);
}

function saved() {
  updateTag(contentTags.images);
  refresh();
}

export async function signImageUpload(
  key: string,
): Promise<{ error: string; upload?: never } | { upload: UploadSignature; error?: never }> {
  await requireRole(MANAGERS, PATH);
  if (!(await slotKind(key))) return { error: NO_SLOT };
  const upload = signUpload();
  if (!upload) return { error: "Photo uploads aren't set up yet (Cloudinary keys missing)." };
  return { upload };
}

/** Called after the browser has uploaded straight to Cloudinary. Trusts only Cloudinary's own record. */
export async function saveImageUpload(key: string, publicId: string): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  if (!(await slotKind(key))) return { error: NO_SLOT };

  let oldAssetId: string | null = null;
  try {
    const verified = await verifyUpload(publicId);
    if (!verified.upload) return { error: verified.error };
    const asset = verified.upload;

    const db = getDb();
    oldAssetId = await db.$transaction(async (tx) => {
      const media = await upsertAsset(tx, asset, me.id);
      const before = await tx.imageSlot.findUnique({ where: { key }, select: { assetId: true } });
      await tx.imageSlot.upsert({
        where: { key },
        create: { key, assetId: media.id },
        update: { assetId: media.id },
      });
      return before?.assetId && before.assetId !== media.id ? before.assetId : null;
    });

    await logActivity({
      userId: me.id,
      action: "image.upload",
      entity: "ImageSlot",
      entityId: key,
      details: { key, publicId, bytes: asset.bytes, width: asset.width, height: asset.height },
    });
  } catch (error) {
    console.error("[images] save upload failed", error);
    return { error: SAVE_FAILED };
  }

  saved();
  await removeIfUnused(oldAssetId);
  return { success: "Photo saved. It's on the site now." };
}

/** Back to the bundled photo (or the empty frame for a result slot). Her alt text goes too: it described her photo. */
export async function resetImage(key: string): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const kind = await slotKind(key);
  if (!kind) return { error: NO_SLOT };

  let oldAssetId: string | null = null;
  try {
    const db = getDb();
    const before = await db.imageSlot.findUnique({ where: { key }, select: { assetId: true } });
    if (!before?.assetId) return { success: kind === "result" ? "No photo here yet." : "Already showing the default photo." };
    oldAssetId = before.assetId;
    await db.imageSlot.update({ where: { key }, data: { assetId: null, alt: null } });
    await logActivity({ userId: me.id, action: "image.reset", entity: "ImageSlot", entityId: key, details: { key } });
  } catch (error) {
    console.error("[images] reset failed", error);
    return { error: SAVE_FAILED };
  }

  saved();
  await removeIfUnused(oldAssetId);
  return { success: kind === "result" ? "Photo removed." : "Default photo back on the site." };
}

const textSchema = z.object({ alt: text("Description", ALT_MAX).optional() });

/** Alt text (hero, story, results). */
export async function saveImageText(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const key = formData.get("key");
  const kind = await slotKind(key);
  if (!kind || typeof key !== "string") return { error: NO_SLOT };

  const raw = fields(formData, ["alt"] as const);
  const parsed = textSchema.safeParse({ alt: altEditable(key, kind) ? raw.alt : undefined });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const data = parsed.data;
  if (data.alt === undefined) return { error: "This photo has no text to edit." };

  try {
    await getDb().imageSlot.upsert({ where: { key }, create: { key, ...data }, update: data });
    await logActivity({ userId: me.id, action: "image.text", entity: "ImageSlot", entityId: key, details: { key, ...data } });
  } catch (error) {
    console.error("[images] save text failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  return { success: "Saved." };
}
