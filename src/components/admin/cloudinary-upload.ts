import type { UploadSignature } from "@/server/media/cloudinary";

/** Browser-side upload helper shared by the photos page and the reviews page. */

export type UploadResult = { publicId?: string; error?: string };

/** Straight to Cloudinary with the server's signature, so we get progress and skip Vercel's body limit. */
export function uploadToCloudinary(
  file: File,
  upload: UploadSignature,
  onProgress: (percent: number) => void,
): Promise<UploadResult> {
  return new Promise((resolve) => {
    const body = new FormData();
    body.append("file", file);
    body.append("api_key", upload.apiKey);
    body.append("timestamp", String(upload.timestamp));
    body.append("folder", upload.folder);
    body.append("allowed_formats", upload.allowedFormats);
    body.append("signature", upload.signature);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", upload.uploadUrl);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      try {
        const res = JSON.parse(xhr.responseText) as { public_id?: string; error?: { message?: string } };
        if (xhr.status === 200 && res.public_id) return resolve({ publicId: res.public_id });
        console.warn("[upload] rejected", xhr.status, res.error?.message);
        const message = res.error?.message ?? "";
        // 401 = our Cloudinary keys are wrong (e.g. "Invalid Signature ... allowed_formats=..."), not her photo.
        if (xhr.status === 401 || /signature|api_key|api_secret/i.test(message)) {
          return resolve({ error: "Photo uploads are not set up correctly (Cloudinary keys). Ask your developer." });
        }
        resolve({
          error: /file format|invalid image/i.test(message) ? "Use a JPG, PNG or WebP photo." : "Upload failed. Try again.",
        });
      } catch {
        resolve({ error: "Upload failed. Try again." });
      }
    };
    xhr.onerror = () => resolve({ error: "Upload failed. Check your connection and try again." });
    xhr.send(body);
  });
}
