/** Upload rules and Cloudinary URL helpers, shared by the admin page and the server. */

export const UPLOAD_FOLDER = "decitric";
export const UPLOAD_FORMATS = ["jpg", "png", "webp"] as const;
export const UPLOAD_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_UPLOAD_LABEL = "5 MB";

/**
 * The URL the site loads. next/image does the resizing and AVIF/WebP, so Cloudinary only
 * caps the source at 2400px wide: a 5 MB phone photo would otherwise be fetched whole.
 */
export function deliveryUrl(secureUrl: string): string {
  return secureUrl.replace("/image/upload/", "/image/upload/c_limit,w_2400/");
}
