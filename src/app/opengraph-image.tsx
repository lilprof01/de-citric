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
async function frauncesFont() {
  "use cache";
  cacheLife("max");
  const file = await readFile(join(process.cwd(), "src/assets/fonts/Fraunces-SemiBold.ttf"));
  return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
}

export default async function Image() {
  const [fraunces, { business }] = await Promise.all([frauncesFont(), getSettings()]);
  // "DE-CITRIC" big, "SKINCARE" under it; a renamed shop keeps the same layout.
  const wordmark = business.shortName.toUpperCase();
  const rest = business.name.toLowerCase().startsWith(business.shortName.toLowerCase())
    ? business.name.slice(business.shortName.length).trim()
    : business.name;
  const subline = rest.toUpperCase();
  // 112px fits about 9 letters beside the monogram; longer names shrink to stay on one line.
  const wordmarkSize = Math.min(112, Math.floor(920 / Math.max(wordmark.length, 1)));
  // Monogram from the short name's parts: "De-citric" -> "DC".
  const monogram = (business.shortName.match(/[A-Za-z]+/g) ?? ["D"]).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 88px",
        background: "radial-gradient(circle at 80% 40%, #1f6b45 0%, #154a30 36%, #10241a 74%)",
        color: "#f3f4ea",
        fontFamily: "Fraunces",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: wordmarkSize, letterSpacing: "0.08em", lineHeight: 1 }}>{wordmark}</div>
        {subline && (
          <div style={{ marginTop: 18, fontSize: 28, letterSpacing: "0.45em", color: "#c8d45a" }}>{subline}</div>
        )}
        <div style={{ marginTop: 40, width: 96, height: 3, borderRadius: 2, background: "#c8d45a" }} />
        <div style={{ marginTop: 36, fontSize: 36 }}>Glow soaps · Face & body creams · Lip & hair care</div>
        <div style={{ marginTop: 14, fontSize: 28, color: "#e5edd9" }}>Delivery across Nigeria</div>
      </div>
      <div
        style={{
          width: 220,
          height: 220,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 48,
          background: "#f3f4ea",
          color: "#154a30",
          fontSize: 112,
          letterSpacing: "-0.02em",
        }}
      >
        {monogram}
      </div>
    </div>,
    { ...size, fonts: [{ name: "Fraunces", data: fraunces, style: "normal", weight: 600 }] },
  );
}
