import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { business } from "@/content/site";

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

/** Her logo (same artwork as components/logo.tsx) as a data URL, the form ImageResponse accepts. */
async function logoDataUrl() {
  "use cache";
  cacheLife("max");
  const file = await readFile(join(process.cwd(), "src/assets/logo.svg"));
  return `data:image/svg+xml;base64,${file.toString("base64")}`;
}

export default async function Image() {
  const [fraunces, logo] = await Promise.all([frauncesFont(), logoDataUrl()]);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 72px",
        background: "radial-gradient(circle at 80% 40%, #006838 0%, #004a28 36%, #10241a 74%)",
        color: "#f3f4ea",
        fontFamily: "Fraunces",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: 440 }}>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 52, lineHeight: 1.2 }}>
          <span>Glow soaps</span>
          <span>Face & body creams</span>
          <span>Lip & hair care</span>
        </div>
        <div style={{ marginTop: 36, width: 96, height: 3, borderRadius: 2, background: "#f8c024" }} />
        <div style={{ marginTop: 32, fontSize: 30, color: "#e5edd9" }}>Delivery across Nigeria</div>
      </div>
      <div
        style={{
          width: 560,
          height: 400,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 48,
          background: "#ffffff",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse draws plain img only */}
        <img src={logo} alt="" width={456} height={235} />
      </div>
    </div>,
    { ...size, fonts: [{ name: "Fraunces", data: fraunces, style: "normal", weight: 600 }] },
  );
}
