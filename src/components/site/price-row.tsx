"use client";

import { AddToCart } from "@/components/cart/cart-buttons";
import type { PriceItem } from "@/content/site";
import { formatNaira } from "@/lib/utils";

/** Class for the <li> around a PriceRowContent. */
export const priceRowClass = "flex items-end gap-4 border-b border-line/70 py-5";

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
      {item.pricing === "from" && (
        <span className="mr-1 text-[11px] tracking-[0.18em] text-muted">FROM</span>
      )}
      {formatNaira(item.priceKobo)}
    </>
  );
}

/** Name, dotted leader, price and the Add / qty control of one product row. */
export function PriceRowContent({ item }: { item: PriceItem }) {
  return (
    <>
      <div className="flex min-w-0 flex-col gap-1">
        <span className="font-display text-[clamp(1.4rem,2.6vw,2rem)] leading-tight">
          {item.name}
        </span>
        {item.note && <span className="text-[13px] text-muted">{item.note}</span>}
      </div>
      <span
        aria-hidden
        className="mb-2 hidden flex-1 border-b border-dotted border-muted/40 sm:block"
      />
      <span className="ml-auto shrink-0 text-right text-[15px] font-medium sm:ml-0">
        <PriceValue item={item} />
      </span>
      <div className="flex shrink-0 self-center">
        {item.bookable ? (
          <AddToCart id={item.id} name={item.name} />
        ) : (
          <span className="text-[11px] tracking-[0.18em] text-muted">SOLD OUT</span>
        )}
      </div>
    </>
  );
}
