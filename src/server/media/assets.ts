import "server-only";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL, UPLOAD_FORMATS } from "@/lib/media";
import { getDb } from "@/server/db";
import { type CloudinaryAsset, destroyAsset, fetchAsset, isOwnPublicId } from "./cloudinary";

/**
 * Upload bookkeeping shared by the photo slots and reviews: check what actually arrived at
 * Cloudinary, record it as a MediaAsset, and delete it once nothing uses it.
 */

export type VerifiedUpload = CloudinaryAsset;

/** Trusts only Cloudinary's own record. Oversized or wrong-format files are deleted there. */
export async function verifyUpload(
  publicId: unknown,
): Promise<{ upload: VerifiedUpload; error?: never } | { error: string; upload?: never }> {
  if (typeof publicId !== "string" || !isOwnPublicId(publicId)) return { error: "That upload isn't valid. Try again." };
  const asset = await fetchAsset(publicId);
  if (!asset) return { error: "The upload didn't arrive. Try again." };
  const formatOk = (UPLOAD_FORMATS as readonly string[]).includes(asset.format);
  if (!formatOk || asset.bytes > MAX_UPLOAD_BYTES) {
    await destroyAsset(publicId);
    return { error: formatOk ? `That photo is over ${MAX_UPLOAD_LABEL}.` : "Use a JPG, PNG or WebP photo." };
  }
  return { upload: asset };
}

/** Creates the MediaAsset row (or finds it, if this publicId was saved before). */
/** Anything with the mediaAsset model: the app's (extended) client or a transaction from it. */
type MediaClient = Pick<ReturnType<typeof getDb>, "mediaAsset">;

export function upsertAsset(tx: MediaClient, upload: VerifiedUpload, userId: string) {
  return tx.mediaAsset.upsert({
    where: { publicId: upload.publicId },
    create: {
      publicId: upload.publicId,
      url: upload.secureUrl,
      width: upload.width,
      height: upload.height,
      bytes: upload.bytes,
      format: upload.format,
      uploadedById: userId,
    },
    update: {},
    select: { id: true },
  });
}

/** Deletes an upload (DB row + Cloudinary file) once no slot or review uses it. Never throws. */
export async function removeIfUnused(assetId: string | null | undefined): Promise<void> {
  if (!assetId) return;
  try {
    const db = getDb();
    const [slots, reviews] = await Promise.all([
      db.imageSlot.count({ where: { assetId } }),
      db.review.count({ where: { imageAssetId: assetId } }),
    ]);
    if (slots + reviews > 0) return;
    const asset = await db.mediaAsset.delete({ where: { id: assetId }, select: { publicId: true } }).catch(() => null);
    if (asset) await destroyAsset(asset.publicId);
  } catch (error) {
    console.error("[media] cleanup failed", error);
  }
}
