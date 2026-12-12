import type { Metadata } from "next";
import { AddPriceForm, PriceList } from "@/components/admin/prices-editor";
import { labelClass } from "@/components/admin/styles";
import { MANAGERS, requireRole } from "@/server/auth/session";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "Products" };

export default async function PricesPage() {
  await requireRole(MANAGERS, "/admin/prices");
  const db = getDb();
  const [items, categories] = await Promise.all([
    db.priceItem.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        categoryId: true,
        name: true,
        note: true,
        pricing: true,
        priceKobo: true,
        priceMaxKobo: true,
        showPrice: true,
        visible: true,
        bookable: true,
      },
    }),
    db.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, name: true, visible: true },
    }),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl md:text-5xl">Products</h1>
        <p className="text-[15px] text-muted">
          The products on the site and in the cart, grouped by category. Tap a product to change it.
          Changes show on the site straight away. Past orders keep the price they were ordered at.
        </p>
      </div>

      <PriceList items={items} categories={categories} />

      <section className="flex flex-col gap-5">
        <h2 className={labelClass}>ADD A PRODUCT</h2>
        <AddPriceForm categories={categories} />
      </section>
    </div>
  );
}
