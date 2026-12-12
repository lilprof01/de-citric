import { faqList, policyItems } from "@/content/copy";
import { pickup } from "@/content/site";
import { itemPriceLabel } from "@/lib/booking";
import { getReviewQuotes, getSiteContent } from "@/server/content";

/**
 * Plain-text facts for AI answer engines (https://llmstxt.org). Built from site content.
 * Prerendered: every read inside getSiteContent is "use cache".
 */
export async function GET() {
  const [content, quotes] = await Promise.all([getSiteContent(), getReviewQuotes()]);
  const { business, payment, priceList } = content;
  const prices = priceList.filter((p) => p.visible).sort((a, b) => a.sortOrder - b.sortOrder);
  const categories = content.categories
    .filter((c) => c.visible && prices.some((p) => p.categoryId === c.id))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const lines = [
    `# ${business.name}`,
    ``,
    `> ${business.description} Owner: ${business.owner}. Tagline: ${business.tagline}.`,
    ``,
    `## Delivery and contact`,
    `- ${business.addressLines.join(". ")}.`,
    `- Areas served: ${business.areaServed.join(", ")}`,
    ...(pickup.enabled
      ? [`- Pickup in ${pickup.area} only: ${business.hours.map((h) => `${h.days}, ${h.hours}`).join("; ")}`]
      : []),
    `- Phone and WhatsApp: ${business.phoneDisplay} (${business.phoneE164})`,
    ...(business.email ? [`- Email: ${business.email}`] : []),
    `- Instagram: ${business.instagram}`,
    `- TikTok: ${business.tiktok}`,
    `- Website: ${business.url}`,
    ``,
    `## Products (Nigerian naira, fixed and non-negotiable)`,
    ...categories.flatMap((c) => [
      ``,
      `### ${c.name}`,
      `${c.tagline}. ${c.description}`,
      ...prices
        .filter((p) => p.categoryId === c.id)
        .map((p) => `- ${p.name}: ${itemPriceLabel(p)}${p.note ? ` (${p.note})` : ""}`),
    ]),
    ``,
    `## Ordering`,
    `- Order on ${business.url}: add products to the cart, choose ${pickup.enabled ? "delivery or pickup" : "delivery"}, and the order is sent to the shop on WhatsApp.`,
    `- Full payment by bank transfer to ${payment.bankName}. Customers send proof of payment on WhatsApp; the order is confirmed when the shop replies. Delivery fees are confirmed on WhatsApp.`,
    ``,
    `## Policies`,
    ...policyItems().map((p) => `- ${p.title}: ${p.body}`),
    ``,
    ...(quotes.length > 0
      ? [
          `## What clients say`,
          ...quotes.map(
            (q) =>
              `- "${q.body.replace(/\s+/g, " ").trim()}" (${q.author}${q.service ? `, ${q.service}` : ""}${q.rating > 0 ? `, ${q.rating} of 5 stars` : ""})`,
          ),
          ``,
        ]
      : []),
    `## FAQ`,
    ...faqList(content).flatMap((f) => [``, `### ${f.q}`, f.a]),
    ``,
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
