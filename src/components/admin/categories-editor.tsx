"use client";

import { createCategory, deleteCategory, moveCategory, updateCategory } from "@/app/admin/actions/categories";
import { formatNaira } from "@/lib/utils";
import { Checkbox, EditorForm, EditorRow, RowTools } from "./editor";
import { inputClass } from "./styles";
import { Field } from "./ui";

export type CategoryEditRow = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  showPrice: boolean;
  visible: boolean;
  /** Products in it (any visibility). */
  productCount: number;
  /** Cheapest visible priced product, or null. */
  fromKobo: number | null;
};

function CategoryFields({ category }: { category?: CategoryEditRow }) {
  return (
    <>
      {category && <input type="hidden" name="id" value={category.id} />}
      <Field label="Name">
        <input name="name" required maxLength={60} defaultValue={category?.name} className={inputClass} />
      </Field>
      <Field label="Tagline" hint="One short line under the name.">
        <input name="tagline" required maxLength={80} defaultValue={category?.tagline} className={inputClass} />
      </Field>
      <Field label="Description">
        <textarea
          name="description"
          required
          maxLength={400}
          rows={4}
          defaultValue={category?.description}
          className={`${inputClass} h-auto py-3`}
        />
      </Field>
      <div className="flex flex-col gap-3">
        <Checkbox
          name="showPrice"
          label="Show “from” price"
          defaultChecked={category?.showPrice ?? true}
          hint="The cheapest product in it, shown on the card."
        />
        <Checkbox
          name="visible"
          label="Show on the site"
          defaultChecked={category?.visible ?? true}
          hint="Hiding a category also hides its products."
        />
      </div>
    </>
  );
}

function meta(c: CategoryEditRow) {
  const count = `${c.productCount} product${c.productCount === 1 ? "" : "s"}`;
  if (!c.showPrice) return `${count} · no price on card`;
  return c.fromKobo === null ? count : `${count} · from ${formatNaira(c.fromKobo)}`;
}

export function CategoryList({ categories }: { categories: CategoryEditRow[] }) {
  return (
    <ul className="flex flex-col divide-y divide-line border-y border-line">
      {categories.map((c, i) => (
        <EditorRow
          key={c.id}
          title={c.name}
          meta={meta(c)}
          hidden={!c.visible}
          tools={
            <RowTools
              name={c.name}
              isFirst={i === 0}
              isLast={i === categories.length - 1}
              onMove={(d) => moveCategory(c.id, d)}
              onDelete={() => deleteCategory(c.id)}
            />
          }
        >
          <EditorForm action={updateCategory} submitLabel="SAVE">
            <CategoryFields category={c} />
          </EditorForm>
        </EditorRow>
      ))}
    </ul>
  );
}

export function AddCategoryForm() {
  return (
    <EditorForm action={createCategory} submitLabel="ADD CATEGORY" pendingLabel="ADDING…" resetOnSuccess>
      <CategoryFields />
    </EditorForm>
  );
}
