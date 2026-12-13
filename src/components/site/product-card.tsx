"use client";

import { AddToCart } from "@/components/cart/cart-buttons";
import type { PriceItem } from "@/content/site";
import { formatNaira } from "@/lib/utils";

function PriceValue({ item }: { item: PriceItem }) {
  if (!item.showPrice) return <>Enquire</>;
  if (item.pricing === "range" && item.priceMaxKobo) {
    return (
      <>
        {formatNaira(item.priceKobo)} to {formatNaira(item.priceMaxKobo)}
      </>
    );
  }
  return (
    <>
      {item.pricing === "from" && <span className="mr-1 text-[11px] tracking-[0.18em] text-muted">FROM</span>}
      {formatNaira(item.priceKobo)}
    </>
  );
}

/** One product as a text card: category tag, name, note, price and the Add / qty control. */
export function ProductCard({ item, categoryName }: { item: PriceItem; categoryName: string }) {
  return (
    <div className="flex h-full flex-col gap-3 rounded-card border border-line bg-bg p-6 transition-colors duration-300 hover:border-accent/50">
      <span className="text-[12px] font-medium text-accent-ink">{categoryName}</span>
      <span className="font-display text-[26px] leading-tight">{item.name}</span>
      {item.note && <span className="text-[14px] leading-relaxed text-muted">{item.note}</span>}
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
        <span className="text-[16px] font-semibold">
          <PriceValue item={item} />
        </span>
        {item.bookable ? (
          <AddToCart id={item.id} name={item.name} />
        ) : (
          <span className="text-[11px] tracking-[0.18em] text-muted">SOLD OUT</span>
        )}
      </div>
    </div>
  );
}
