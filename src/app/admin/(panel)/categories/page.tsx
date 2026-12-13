import type { Metadata } from "next";
import { AddCategoryForm, CategoryList } from "@/components/admin/categories-editor";
import { labelClass } from "@/components/admin/styles";
import { MANAGERS, requireRole } from "@/server/auth/session";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireRole(MANAGERS, "/admin/categories");
  const rows = await getDb().category.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      tagline: true,
      description: true,
      showPrice: true,
      visible: true,
      products: { select: { priceKobo: true, showPrice: true, visible: true } },
    },
  });
  const categories = rows.map(({ products, ...c }) => {
    const prices = products.filter((p) => p.visible && p.showPrice && p.priceKobo > 0).map((p) => p.priceKobo);
    return { ...c, productCount: products.length, fromKobo: prices.length ? Math.min(...prices) : null };
  });

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl md:text-5xl">Categories</h1>
        <p className="text-[15px] text-muted">
          Your product groups, shown as cards on the site and as tabs in the product list. Tap one
          to change it, or untick “Show on the site” to hide it. Products are on the Products page.
        </p>
      </div>

      <CategoryList categories={categories} />

      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h2 className={labelClass}>ADD A CATEGORY</h2>
          <p className="text-[14px] text-muted">
            A new category shows a stand-in photo until you upload its own on the Photos page.
          </p>
        </div>
        <AddCategoryForm />
      </section>
    </div>
  );
}
