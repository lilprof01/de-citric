"use client";

import {
  createPriceItem,
  deletePriceItem,
  movePriceItem,
  updatePriceItem,
} from "@/app/admin/actions/prices";
import type { Pricing } from "@/content/site";
import { itemPriceLabel } from "@/lib/booking";
import { Checkbox, EditorForm, EditorRow, RowTools } from "./editor";
import { inputClass } from "./styles";
import { Field } from "./ui";

export type CategoryOption = { id: string; name: string; visible: boolean };

export type PriceRow = {
  id: string;
  categoryId: string;
  name: string;
  note: string | null;
  pricing: Pricing;
  priceKobo: number;
  priceMaxKobo: number | null;
  showPrice: boolean;
  visible: boolean;
  bookable: boolean;
};

const pricingLabels: Record<Pricing, string> = {
  fixed: "Fixed price (₦14,000)",
  from: "Starting price (from ₦14,000)",
  range: "Price range (₦18,000 to ₦23,000)",
};

const naira = (kobo: number | null | undefined) => (kobo ? String(kobo / 100) : "");

function PriceFields({ item, categories }: { item?: PriceRow; categories: CategoryOption[] }) {
  return (
    <>
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name">
          <input name="name" required maxLength={60} defaultValue={item?.name} className={inputClass} />
        </Field>
        <Field label="Category">
          <select name="category" required defaultValue={item?.categoryId ?? categories[0]?.id} className={inputClass}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.visible ? c.name : `${c.name} (hidden)`}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Small note (optional)" hint="Shows under the name, e.g. “Soap, body cream and lip scrub”.">
        <input name="note" maxLength={80} defaultValue={item?.note ?? ""} className={inputClass} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Price shows as">
          <select name="pricing" defaultValue={item?.pricing ?? "fixed"} className={inputClass}>
            {(Object.keys(pricingLabels) as Pricing[]).map((p) => (
              <option key={p} value={p}>
                {pricingLabels[p]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Price (₦)" hint="Lowest price for a range.">
          <input
            name="price"
            inputMode="numeric"
            required
            defaultValue={item ? String(item.priceKobo / 100) : ""}
            className={inputClass}
          />
        </Field>
        <Field label="Highest price (₦)" hint="Only for a range.">
          <input name="priceMax" inputMode="numeric" defaultValue={naira(item?.priceMaxKobo)} className={inputClass} />
        </Field>
      </div>
      <div className="flex flex-col gap-3">
        <Checkbox name="showPrice" label="Show price" defaultChecked={item?.showPrice ?? true} hint="Untick to show “price on enquiry”." />
        <Checkbox name="visible" label="Show on the site" defaultChecked={item?.visible ?? true} />
        <Checkbox
          name="bookable"
          label="Can be ordered online"
          defaultChecked={item?.bookable ?? true}
          hint="Untick when it's out of stock: it stays in the list but can't be added to the cart."
        />
      </div>
    </>
  );
}

export function PriceList({ items, categories }: { items: PriceRow[]; categories: CategoryOption[] }) {
  const groups = categories.filter((c) => items.some((p) => p.categoryId === c.id));
  return (
    <div className="flex flex-col gap-10">
      {groups.map((c) => {
        const group = items.filter((p) => p.categoryId === c.id);
        return (
          <section key={c.id} className="flex flex-col gap-2">
            <h2 className="font-display text-2xl">
              {c.name}
              {!c.visible && <span className="ml-2 text-[14px] text-muted">(hidden category)</span>}
            </h2>
            <ul className="flex flex-col divide-y divide-line border-y border-line">
              {group.map((item, i) => (
                <EditorRow
                  key={item.id}
                  title={item.name}
                  meta={itemPriceLabel(item)}
                  hidden={!item.visible}
                  tools={
                    <RowTools
                      name={item.name}
                      isFirst={i === 0}
                      isLast={i === group.length - 1}
                      onMove={(d) => movePriceItem(item.id, d)}
                      onDelete={() => deletePriceItem(item.id)}
                    />
                  }
                >
                  <EditorForm action={updatePriceItem} submitLabel="SAVE">
                    <PriceFields item={item} categories={categories} />
                  </EditorForm>
                </EditorRow>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export function AddPriceForm({ categories }: { categories: CategoryOption[] }) {
  if (categories.length === 0) {
    return <p className="text-[14px] text-muted">Add a category on the Categories page first.</p>;
  }
  return (
    <EditorForm action={createPriceItem} submitLabel="ADD PRODUCT" pendingLabel="ADDING…" resetOnSuccess>
      <PriceFields categories={categories} />
    </EditorForm>
  );
}
