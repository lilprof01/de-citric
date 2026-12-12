import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

export function formatNaira(kobo: number) {
  return naira.format(kobo / 100);
}

/** `number` is the shop WhatsApp number in international format without "+" (business.whatsapp). */
export function whatsappLink(number: string, message?: string) {
  const text = message ?? "Hi De-citric, I have a question about your products.";
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
