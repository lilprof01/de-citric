/** Upload rules and Cloudinary URL helpers, shared by the admin page and the server. */

export const UPLOAD_FOLDER = "decitric";
export const UPLOAD_FORMATS = ["jpg", "png", "webp"] as const;
export const UPLOAD_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** File picker filter: types plus extensions, for files whose type the OS reports oddly. */
export const UPLOAD_ACCEPT = [...UPLOAD_MIME_TYPES, ".jpg", ".jpeg", ".png", ".webp"].join(",");
/**
 * Browser-side pre-check only (Cloudinary's record is checked again on the server).
 * Some PCs/phones report a JPG as "", "image/jpg" or "image/pjpeg", so a blank or
 * odd type falls back to the file name. Anything clearly another type is refused.
 */
export function looksLikeUploadImage(file: { type: string; name: string }): boolean {
  if (UPLOAD_MIME_TYPES.includes(file.type)) return true;
  const typeUnclear = file.type === "" || file.type === "image/jpg" || file.type === "image/pjpeg";
  return typeUnclear && /\.(jpe?g|jfif|png|webp)$/i.test(file.name.trim());
}

/** The refusal message, naming what the file actually is (e.g. an iPhone HEIC photo saved as .jpg). */
export function wrongTypeMessage(file: { type: string; name: string }): string {
  const ext = /\.([a-z0-9]+)$/i.exec(file.name.trim())?.[1]?.toLowerCase();
  const kind = file.type.replace(/^image\//, "").toUpperCase() || (ext ? ext.toUpperCase() : "");
  const known: Record<string, string> = { HEIC: "an iPhone HEIC photo", HEIF: "an iPhone HEIF photo", AVIF: "an AVIF image", GIF: "a GIF" };
  const what = known[kind] ?? (kind ? `a ${kind} file` : "a file of unknown type");
  return `This is ${what}${ext ? ` (.${ext})` : ""}, not a JPG, PNG or WebP photo. Save or export it as JPG and try again.`;
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_UPLOAD_LABEL = "5 MB";

/**
 * The URL the site loads. next/image does the resizing and AVIF/WebP, so Cloudinary only
 * caps the source at 2400px wide: a 5 MB phone photo would otherwise be fetched whole.
 */
export function deliveryUrl(secureUrl: string): string {
  return secureUrl.replace("/image/upload/", "/image/upload/c_limit,w_2400/");
}
