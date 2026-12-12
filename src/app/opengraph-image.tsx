import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { business } from "@/content/site";
import { getSettings } from "@/server/content";

/** Next only takes a static string here; the picture itself is drawn from the DB. */
export const alt = `${business.name}: glow soaps, face and body creams, lip and hair care`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Cached so the image stays prerendered under Cache Components (file reads are uncached IO). */
async function italianaFont() {
  "use cache";
  cacheLife("max");
  const file = await readFile(join(process.cwd(), "src/assets/fonts/Italiana-Regular.ttf"));
  return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
}

export default async function Image() {
  const [italiana, { business }] = await Promise.all([italianaFont(), getSettings()]);
  // "DE-CITRIC" big, "SKINCARE" under it; a renamed shop keeps the same layout.
  const wordmark = business.shortName.toUpperCase();
  const rest = business.name.toLowerCase().startsWith(business.shortName.toLowerCase())
    ? business.name.slice(business.shortName.length).trim()
    : business.name;
  const subline = rest.toUpperCase();
  // 150px fits about 7 letters beside the mark; longer names shrink to stay on one line.
  const wordmarkSize = Math.min(150, Math.floor(1050 / Math.max(wordmark.length, 1)));

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 96px",
        background: "radial-gradient(circle at 78% 40%, #5b2d86 0%, #2a1838 38%, #150f1a 72%)",
        color: "#f3edf7",
        fontFamily: "Italiana",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: wordmarkSize, letterSpacing: "0.3em", lineHeight: 1 }}>{wordmark}</div>
        {subline && (
          <div style={{ marginTop: 18, fontSize: 30, letterSpacing: "0.5em", color: "#cdb0ea" }}>{subline}</div>
        )}
        <div style={{ marginTop: 44, width: 96, height: 2, background: "#b48ddb" }} />
        <div style={{ marginTop: 40, fontSize: 38 }}>Glow soaps · Face & body creams · Lip & hair care</div>
        <div style={{ marginTop: 14, fontSize: 30, color: "#cdb0ea" }}>Delivery across Nigeria</div>
      </div>
      <svg width="260" height="260" viewBox="0 0 64 64">
        <g fill="none" stroke="#e4d2f5" strokeWidth="2.4" strokeLinecap="round">
          <path d="M10 28c6 10 14 14 22 14s16-4 22-14" />
          <path d="M16 36l-5 8" />
          <path d="M24 40l-3 9" />
          <path d="M32 42v9" />
          <path d="M40 40l3 9" />
          <path d="M48 36l5 8" />
        </g>
      </svg>
    </div>,
    { ...size, fonts: [{ name: "Italiana", data: italiana, style: "normal", weight: 400 }] },
  );
}
