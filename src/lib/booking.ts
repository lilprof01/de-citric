import type { Payment, PriceItem } from "@/content/site";
import { formatNaira, whatsappLink } from "@/lib/utils";

/**
 * Cart and order maths. Pure functions: the product list and settings are passed in
 * (they come from the DB via src/server/content), never imported from site.ts.
 */

export const MAX_QTY = 20;
export const MAX_LINES = 30;

export type Fulfilment = "pickup" | "delivery";

/** One cart line: a product id and how many. */
export type CartLine = { id: string; qty: number };

/** A cart line with its product resolved. */
export type OrderLine = { item: PriceItem; qty: number };

/** Products a customer can add to the cart. */
export function orderableItems(priceList: PriceItem[]) {
  return priceList.filter((p) => p.visible && p.bookable).sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Resolves cart lines against the product list; unknown or no-longer-orderable ids drop out. */
export function linesFromCart(items: PriceItem[], cart: CartLine[]): OrderLine[] {
  const byId = new Map(items.map((p) => [p.id, p]));
  return cart.flatMap(({ id, qty }) => {
    const item = byId.get(id);
    return item ? [{ item, qty: clampQty(qty) }] : [];
  });
}

export function clampQty(qty: number) {
  return Math.min(MAX_QTY, Math.max(1, Math.round(qty) || 1));
}

export function itemPriceLabel(
  item: Pick<PriceItem, "showPrice" | "pricing" | "priceKobo"> & { priceMaxKobo?: number | null },
) {
  if (!item.showPrice) return "price on enquiry";
  if (item.pricing === "range" && item.priceMaxKobo)
    return `${formatNaira(item.priceKobo)} to ${formatNaira(item.priceMaxKobo)}`;
  return `${item.pricing === "from" ? "from " : ""}${formatNaira(item.priceKobo)}`;
}

type QuoteLine = { item: Pick<PriceItem, "showPrice" | "priceKobo" | "pricing">; qty: number };

/**
 * Total = listed (lowest) price x qty. `isMinimum` is true when any product is
 * "from"/range or has no listed price, so the shop confirms the final amount.
 * Delivery is never included: the fee is agreed on WhatsApp.
 */
export function quote(lines: QuoteLine[]) {
  const priced = lines.filter((l) => l.item.showPrice);
  const totalKobo = priced.reduce((sum, l) => sum + l.item.priceKobo * l.qty, 0);
  const isMinimum = lines.some((l) => !l.item.showPrice || l.item.pricing !== "fixed");
  const count = lines.reduce((sum, l) => sum + l.qty, 0);
  return { totalKobo, isMinimum, hasPrice: priced.length > 0, count };
}

export type OrderDetails = {
  lines: OrderLine[];
  name: string;
  fulfilment: Fulfilment;
  address: string;
  note: string;
  /** Saved order's reference (DC-…); absent when the save failed or is still running. */
  reference?: string;
};

/** Shop settings the WhatsApp order message needs. */
export type OrderConfig = { shopName: string; payment: Payment; whatsapp: string };

export function orderWhatsappLink(
  { lines, name, fulfilment, address, note, reference }: OrderDetails,
  { shopName, payment, whatsapp }: OrderConfig,
) {
  const q = quote(lines);
  const text = [
    `Hi ${shopName}, I'd like to place an order.`,
    ``,
    ...(reference ? [`Order ref: ${reference}`] : []),
    `Name: ${name.trim()}`,
    fulfilment === "delivery" ? `Delivery to: ${address.trim()}` : `Pickup`,
    ``,
    `Order:`,
    ...lines.map(({ item, qty }) => `• ${qty} x ${item.name} (${itemPriceLabel(item)})`),
  ];
  if (q.hasPrice) {
    text.push(``, `Total: ${q.isMinimum ? "from " : ""}${formatNaira(q.totalKobo)}`);
    if (fulfilment === "delivery") text.push(`Delivery fee: to be confirmed`);
  }
  if (note.trim()) text.push(``, `Note: ${note.trim()}`);
  text.push(
    ``,
    !q.hasPrice
      ? `Please confirm the total so I can pay.`
      : fulfilment === "delivery"
        ? `Please confirm the delivery fee, then I'll pay the full amount to ${payment.bankName} ${payment.accountNumber} (${payment.accountName}).`
        : `I'll pay to ${payment.bankName} ${payment.accountNumber} (${payment.accountName}) and send my proof of payment here.`,
  );
  return whatsappLink(whatsapp, text.join("\n"));
}
