import type { Metadata } from "next";
import { ImageSection, type SlotView } from "@/components/admin/images-editor";
import { galleryLabels } from "@/content/site";
import { GALLERY_SLOTS, gallerySlotMeta, mainSlots, categorySlotMeta, type SlotMeta } from "@/lib/image-slots";
import { deliveryUrl, MAX_UPLOAD_LABEL } from "@/lib/media";
import { MANAGERS, requireRole } from "@/server/auth/session";
import { CATEGORY_PREFIX, slotDefault } from "@/server/content/images";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "Photos" };

export default async function ImagesPage() {
  await requireRole(MANAGERS, "/admin/images");
  const db = getDb();
  const [rows, categories] = await Promise.all([
    db.imageSlot.findMany({ select: { key: true, alt: true, label: true, asset: { select: { url: true } } } }),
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
  const gallery = Array.from({ length: GALLERY_SLOTS }, (_, i) => {
    const key = `gallery-${i + 1}`;
    return view(key, gallerySlotMeta(i + 1), { label: byKey.get(key)?.label ?? galleryLabels[i] });
  });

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

      <ImageSection title="MAIN PHOTOS" slots={main} />
      <ImageSection
        title="CATEGORIES"
        note="A category you add gets its own spot here. Until you upload one, it shows the main photo."
        slots={categorySlots}
      />
      <ImageSection title="GALLERY" note="Nine fixed spots, in the order they appear." slots={gallery} />
    </div>
  );
}
