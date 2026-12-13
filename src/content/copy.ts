import { pickup, type SiteContent } from "@/content/site";
import { hoursPhrase } from "@/lib/hours";
import { formatNaira } from "@/lib/utils";

/**
 * Site text that quotes back-office values (hours, bank, prices, owner).
 * Pure builders: with the seeded data each returns the exact text the site had when it
 * was hardcoded, and it follows her edits from then on.
 */

type CopyInput = Pick<SiteContent, "business" | "payment" | "priceList" | "openingHours">;


/** Lowest shown price of the visible products, e.g. "₦2,000"; null if none. */
type ProductPrice = Pick<SiteContent["priceList"][number], "visible" | "showPrice" | "priceKobo">;

export function lowestPrice(priceList: ProductPrice[]) {
  const prices = priceList.filter((p) => p.visible && p.showPrice && p.priceKobo > 0).map((p) => p.priceKobo);
  return prices.length ? formatNaira(Math.min(...prices)) : null;
}

/** Layout <meta name="description">. */
export function metaDescription(priceList: ProductPrice[]) {
  const from = lowestPrice(priceList);
  return [
    "Glow soaps, face creams, body creams, lip care and hair care.",
    `${from ? `Prices from ${from}.` : ""}`,
    "Order online for pickup or delivery.",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Story paragraphs. A paragraph's `link` is the closing words, shown as a WhatsApp link. */
export function storyParagraphs(business: SiteContent["business"]): { text: string; link?: string }[] {
  return [
    {
      text: `${business.name} is the work of ${business.owner}. It started with the products she made for her own skin, and grew into a range of soaps, creams and lip care her customers come back for.`,
    },
    { text: "No guesswork: if you are not sure what suits your skin,", link: "reach out for a consultation" },
  ];
}

export const consultationMessage = "Hi De-citric, I would like a skin consultation. My skin type is:";

export function policyItems() {
  return [
    { title: "Pay by transfer", body: "Full payment to our bank account confirms your order." },
    pickup.enabled
      ? {
          title: "Delivery or pickup",
          body: `We deliver across Nigeria, or pick up in ${pickup.area}. The delivery fee is confirmed on WhatsApp.`,
        }
      : { title: "Delivery nationwide", body: "We deliver across Nigeria. The delivery fee is confirmed on WhatsApp." },
    { title: "Fixed prices", body: "Our prices are non-negotiable." },
  ];
}

export function faqList({ payment, openingHours }: CopyInput) {
  const hours = hoursPhrase(openingHours);

  const faqs: { q: string; a: string }[] = [
    {
      q: "How do I order?",
      a: `Add products to your cart, choose ${pickup.enabled ? "pickup or delivery" : "delivery"}, then tap Send order. Your order opens in WhatsApp with every detail filled in, and we reply to confirm.`,
    },
    {
      q: "How do I pay?",
      a: `Pay the full amount by transfer to ${payment.bankName}, account ${payment.accountNumber} (${payment.accountName}), then send your proof of payment on WhatsApp. For delivery, we confirm the delivery fee first.`,
    },
    {
      q: "Do you deliver to my area?",
      a: "Yes. We deliver across Nigeria. The fee depends on your location and is confirmed on WhatsApp before you pay.",
    },
    {
      q: "How long does delivery take?",
      a: "We confirm the timing with you on WhatsApp when you order.",
    },
    ...(pickup.enabled
      ? [
          {
            q: "Can I pick up my order?",
            a: `Yes, in ${pickup.area} only for now. Choose Pickup at checkout and we arrange the place and time on WhatsApp. Pickup hours: ${hours.text}.`,
          },
        ]
      : []),
    {
      q: "Which products are right for my skin?",
      a: "Message us on WhatsApp with your skin type and what you want to improve, and we will suggest a routine.",
    },
  ];
  return faqs;
}

export type Faq = ReturnType<typeof faqList>[number];
