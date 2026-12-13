import {
  business as siteBusiness,
  pickup,
  type PriceItem,
  type SiteContent,
} from "@/content/site";
import { faqList } from "@/content/copy";

const id = (frag: string) => `${siteBusiness.url}/#${frag}`;

/** schema.org Offer for a product. Prices are in naira. */
function offer(item: PriceItem) {
  const base = {
    "@type": "Offer",
    itemOffered: {
      "@type": "Product",
      name: item.name,
      ...(item.note && { description: item.note }),
    },
  };
  if (!item.showPrice) return base;
  const naira = item.priceKobo / 100;
  if (item.pricing === "fixed") return { ...base, price: naira, priceCurrency: "NGN" };
  return {
    ...base,
    priceSpecification: {
      "@type": "PriceSpecification",
      priceCurrency: "NGN",
      minPrice: naira,
      ...(item.priceMaxKobo && { maxPrice: item.priceMaxKobo / 100 }),
    },
  };
}

/**
 * Her uploaded photos (hero, story). Bundled stock defaults are never listed:
 * the stock licence must not imply they show her work. An upload carries `fallback`.
 * Before/after result photos are customers' skin, so they are left out on purpose.
 */
function uploadedPhotos({ images }: Pick<SiteContent, "images">): string[] {
  const urls = [images.hero, images["story-1"], images["story-2"]].filter((img) => img.fallback).map((img) => img.src);
  return [...new Set(urls)];
}

/** One @graph for the home page: Store + WebSite + FAQPage, built from site content. */
export function homeJsonLd(
  content: Pick<
    SiteContent,
    "business" | "openingHours" | "categories" | "priceList" | "payment" | "images"
  >,
) {
  const { business, priceList } = content;
  const shareImage = `${business.url}/opengraph-image`;
  const photos = uploadedPhotos(content);
  const visible = priceList.filter((p) => p.visible).sort((a, b) => a.sortOrder - b.sortOrder);
  const categories = content.categories
    .filter((c) => c.visible && visible.some((p) => p.categoryId === c.id))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Store",
        "@id": id("business"),
        name: business.name,
        alternateName: business.shortName,
        slogan: business.tagline,
        description: business.description,
        url: business.url,
        telephone: business.phoneE164,
        ...(business.email && { email: business.email }),
        image: photos.length > 0 ? [shareImage, ...photos] : shareImage,
        logo: `${business.url}/icon.svg`,
        priceRange: "₦₦",
        currenciesAccepted: "NGN",
        paymentAccepted: "Bank transfer",
        // Online shop with no public address: ships nationwide, pickup arranged on WhatsApp.
        address: { "@type": "PostalAddress", addressCountry: "NG" },
        areaServed: business.areaServed.map((name) => ({ "@type": "Country", name })),
        founder: { "@type": "Person", name: business.owner, alternateName: business.ownerAlias },
        sameAs: [business.instagram, business.tiktok, ...(business.googleBusinessUrl ? [business.googleBusinessUrl] : [])],
        potentialAction: {
          "@type": "OrderAction",
          target: `https://wa.me/${business.whatsapp}`,
          name: pickup.enabled ? "Order on WhatsApp (delivery or pickup)" : "Order on WhatsApp (delivery)",
        },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Products",
          itemListElement: categories.map((c) => ({
            "@type": "OfferCatalog",
            name: c.name,
            itemListElement: visible.filter((p) => p.categoryId === c.id).map(offer),
          })),
        },
      },
      {
        "@type": "WebSite",
        "@id": id("website"),
        url: business.url,
        name: business.name,
        inLanguage: "en-NG",
        publisher: { "@id": id("business") },
      },
      {
        "@type": "FAQPage",
        "@id": id("faq"),
        mainEntity: faqList(content).map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}
