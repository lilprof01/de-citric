import "server-only";
import { createHash } from "node:crypto";
import { UPLOAD_FOLDER, UPLOAD_FORMATS } from "@/lib/media";
import { getEnv } from "@/server/env";

/**
 * Signed direct browser uploads (the file never passes through Vercel, so its 4.5 MB body
 * limit doesn't apply). The browser may only upload into `decitric/` with the signed params;
 * the server then reads the asset back from Cloudinary before trusting anything about it.
 */

export type UploadSignature = {
  uploadUrl: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
};

/** What Cloudinary itself reports for an upload, never what the browser claims. */
export type CloudinaryAsset = {
  publicId: string;
  secureUrl: string;
  width: number;
  height: number;
  bytes: number;
  format: string;
};

type Config = { cloudName: string; apiKey: string; apiSecret: string };

function config(): Config | null {
  const env = getEnv();
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) return null;
  return { cloudName: env.CLOUDINARY_CLOUD_NAME, apiKey: env.CLOUDINARY_API_KEY, apiSecret: env.CLOUDINARY_API_SECRET };
}

export function isMediaConfigured(): boolean {
  return config() !== null;
}

function sign(params: Record<string, string | number>, secret: string): string {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(payload + secret).digest("hex");
}

/** Only our own folder, and no path tricks. */
export function isOwnPublicId(publicId: string): boolean {
  return new RegExp(`^${UPLOAD_FOLDER}/[A-Za-z0-9_-]{1,100}$`).test(publicId);
}

export function signUpload(): UploadSignature | null {
  const cfg = config();
  if (!cfg) return null;
  const timestamp = Math.floor(Date.now() / 1000);
  const allowedFormats = UPLOAD_FORMATS.join(",");
  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/upload`,
    apiKey: cfg.apiKey,
    timestamp,
    folder: UPLOAD_FOLDER,
    allowedFormats,
    signature: sign({ allowed_formats: allowedFormats, folder: UPLOAD_FOLDER, timestamp }, cfg.apiSecret),
  };
}

/** Admin API lookup. null when it doesn't exist (or Cloudinary can't be reached). */
export async function fetchAsset(publicId: string): Promise<CloudinaryAsset | null> {
  const cfg = config();
  if (!cfg || !isOwnPublicId(publicId)) return null;
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cfg.cloudName}/resources/image/upload/${publicId}`,
    {
      headers: { Authorization: `Basic ${Buffer.from(`${cfg.apiKey}:${cfg.apiSecret}`).toString("base64")}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    },
  );
  if (!response.ok) {
    if (response.status !== 404) console.error("[cloudinary] lookup failed", publicId, response.status);
    return null;
  }
  const r = (await response.json()) as {
    public_id: string;
    secure_url: string;
    width: number;
    height: number;
    bytes: number;
    format: string;
  };
  return {
    publicId: r.public_id,
    secureUrl: r.secure_url,
    width: r.width,
    height: r.height,
    bytes: r.bytes,
    format: r.format,
  };
}

/** Deletes the file and purges the CDN copy. Failures are logged, never thrown. */
export async function destroyAsset(publicId: string): Promise<void> {
  const cfg = config();
  if (!cfg || !isOwnPublicId(publicId)) return;
  try {
    const timestamp = Math.floor(Date.now() / 1000);
    const body = new URLSearchParams({
      public_id: publicId,
      invalidate: "true",
      timestamp: String(timestamp),
      api_key: cfg.apiKey,
      signature: sign({ invalidate: "true", public_id: publicId, timestamp }, cfg.apiSecret),
    });
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/destroy`, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) console.error("[cloudinary] destroy failed", publicId, response.status);
  } catch (error) {
    console.error("[cloudinary] destroy failed", publicId, error);
  }
}
