import type { Metadata } from "next";
import { ImageSection, type SlotView } from "@/components/admin/images-editor";
import { resultAlt } from "@/content/site";
import {
  categorySlotMeta,
  mainSlots,
  RESULT_PAIRS,
  RESULT_SIDES,
  resultKey,
  resultSlotMeta,
  type SlotMeta,
} from "@/lib/image-slots";
import { deliveryUrl, MAX_UPLOAD_LABEL } from "@/lib/media";
import { MANAGERS, requireRole } from "@/server/auth/session";
import { CATEGORY_PREFIX, slotDefault } from "@/server/content/images";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "Photos" };

export default async function ImagesPage() {
  await requireRole(MANAGERS, "/admin/images");
  const db = getDb();
  const [rows, categories] = await Promise.all([
    db.imageSlot.findMany({ select: { key: true, alt: true, asset: { select: { url: true } } } }),
    db.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { slug: true, name: true, visible: true },
    }),
  ]);
  const byKey = new Map(rows.map((r) => [r.key, r]));

  const view = (key: string, meta: SlotMeta, extra: Partial<SlotView> = {}): SlotView => {
    const row = byKey.get(key);
    const def = slotDefault(key);
    return {
      key,
      ...meta,
      src: row?.asset ? deliveryUrl(row.asset.url) : def.src,
      isUpload: Boolean(row?.asset),
      alt: row?.alt ?? def.alt,
      ...extra,
    };
  };

  const main = (Object.keys(mainSlots) as (keyof typeof mainSlots)[]).map((k) => view(k, mainSlots[k]));
  const categorySlots = categories.map((c) =>
    view(`${CATEGORY_PREFIX}${c.slug}`, { title: c.name, ...categorySlotMeta }, { hidden: !c.visible }),
  );
  // Result slots have no bundled photo: src "" = empty (the editor shows a placeholder).
  const results = Array.from({ length: RESULT_PAIRS }, (_, i) =>
    RESULT_SIDES.map((side) => {
      const key = resultKey(i + 1, side);
      const row = byKey.get(key);
      return {
        key,
        ...resultSlotMeta(i + 1, side),
        src: row?.asset ? deliveryUrl(row.asset.url) : "",
        isUpload: Boolean(row?.asset),
        alt: row?.alt ?? resultAlt[side],
        noDefault: true,
      } satisfies SlotView;
    }),
  ).flat();

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl md:text-5xl">Photos</h1>
        <p className="text-[15px] text-muted">
          Every photo on the site has a spot here. Upload your own to replace it (JPG, PNG or WebP, up to{" "}
          {MAX_UPLOAD_LABEL}), or put the original back with “Use default photo”. The preview shows how the
          site crops it on phones, so keep faces near the middle.
        </p>
      </div>

      <ImageSection
        title="CATEGORIES"
        note="These cards sit at the top of the home page, in this order. A category you add gets its own spot here. Until you upload one, it shows a stand-in photo."
        slots={categorySlots}
      />
      <ImageSection title="OUR STORY" slots={main} />
      <ImageSection
        title="RESULTS (BEFORE / AFTER)"
        note="Six before/after pairs, in the order they appear. Visitors drag a line across each pair to compare, so take both photos from the same angle, distance and light. Only post customers' photos with their permission. Until you upload a photo, the site shows an empty frame."
        slots={results}
      />
    </div>
  );
}
