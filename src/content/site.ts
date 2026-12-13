import { defaultImage, type ImageDefault, type ImageKey } from "./images";

/** A product category, also shown as a collection card. Editable in the back office. */
export type Category = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  /** Show the "from" price (cheapest visible product) on the card. */
  showPrice: boolean;
  image: string;
  /** Bundled photo to show if her upload fails to load. */
  imageFallback?: string;
  visible: boolean;
  sortOrder: number;
};

export type Pricing = "fixed" | "from" | "range";

/** A product. */
export type PriceItem = {
  id: string;
  categoryId: string;
  name: string;
  note?: string;
  pricing: Pricing;
  priceKobo: number;
  priceMaxKobo?: number;
  showPrice: boolean;
  visible: boolean;
  /** Can be added to the cart. */
  bookable: boolean;
  sortOrder: number;
};

export type Review = {
  id: string;
  author: string;
  service: string;
  /** Can be empty for an image review (e.g. a screenshot of a client's message). */
  body: string;
  /** 1-5; 0 = no stars shown (image reviews only). */
  rating: number;
  visible: boolean;
  /** Her uploaded screenshot or photo, already a Cloudinary delivery URL. */
  image?: { src: string; width: number; height: number };
};

/** One side of a before/after result. No `src` = nothing uploaded yet (the site shows a placeholder frame). */
export type ResultPhoto = { src?: string; alt: string };

export type ResultPair = { id: string; before: ResultPhoto; after: ResultPhoto };

export type OpeningHours = { days: string; hours: string };

/** One row per weekday, 0 = Sunday .. 6 = Saturday. Minutes after midnight (480 = 8:00am). */
export type DayHours = { weekday: number; opensMin: number; closesMin: number; closed: boolean };

export const business = {
  name: "De-citric Skincare",
  /** Canonical origin. Placeholder until the real domain is bought. */
  url: "https://www.decitric.com.ng",
  shortName: "De-citric",
  owner: "Mayowa Adejare",
  ownerAlias: "Mayowa",
  description:
    "De-citric Skincare makes glow soaps, face creams, body creams, lip care and hair care, with delivery across Nigeria.",
  phoneDisplay: "0906 845 3104",
  phoneE164: "+2349068453104",
  whatsapp: "2349068453104",
  /** null hides the email everywhere until she has a real address. */
  email: null as string | null,
  instagram: "https://www.instagram.com/decitricskincare_ng/",
  instagramHandle: "@decitricskincare_ng",
  tiktok: "https://www.tiktok.com/@decitricskincare_ng",
  tiktokHandle: "@decitricskincare_ng",
  /** No public shop address: orders ship nationwide, pickup is arranged on WhatsApp. */
  addressLines: ["Delivery across Nigeria", "Pickup in Ibadan by arrangement"],
  mapQuery: "",
  /** Unused while there is no public address (kept for the settings row). */
  geo: { lat: 0, lng: 0 },
  mapUrl: "",
  hours: [{ days: "Monday to Sunday", hours: "9:00am to 6:00pm" }] satisfies OpeningHours[],
  /** Not shown on this site (kept for the settings row). */
  tiktokLikes: "",
  tagline: "Soft · Even · Glowing",
  /** Pickup hours, 24h, every day. */
  opens: "09:00",
  closes: "18:00",
  areaServed: ["Nigeria"],
  /** Her Google Business Profile link, set in the back office once the profile exists. */
  googleBusinessUrl: null as string | null,
};

/** Where orders are paid (full amount by transfer). */
export const payment = {
  bankName: "Palmpay",
  accountNumber: "9068453104",
  accountName: "Mayowa Adejare",
};

/**
 * Pickup switch (not yet a back-office setting). enabled: false hides Pickup at checkout,
 * the server then rejects pickup orders, and the pickup copy drops out of the site.
 */
export const pickup = { enabled: true, area: "Ibadan" };

/** Order settings. Pickup hours come from the weekly opening hours. */
export const booking = {
  timeZone: "Africa/Lagos",
};

export type Business = typeof business;
export type Payment = typeof payment;
export type BookingRules = typeof booking;
/** Rules plus the weekly pickup hours (built in src/server/content). */
export type BookingSettings = BookingRules & { week: DayHours[] };

/** Everything the public pages read that the back office can edit. Built by src/server/content. */
export type SiteContent = {
  business: Business;
  openingHours: DayHours[];
  payment: Payment;
  booking: BookingSettings;
  categories: Category[];
  priceList: PriceItem[];
  reviews: Review[];
  results: ResultPair[];
  images: Record<ImageKey, ImageDefault>;
};

const category = (
  slug: string,
  name: string,
  tagline: string,
  description: string,
  sortOrder: number,
): Category => ({
  id: `cat-${slug}`,
  slug,
  name,
  tagline,
  description,
  showPrice: true,
  image: defaultImage(`category:${slug}` as ImageKey).src,
  visible: true,
  sortOrder,
});

// Dummy catalogue: she edits all of it in the back office.
export const categories: Category[] = [
  category("soaps", "Glow soaps", "Turmeric · Kojic · Black soap", "Handmade bars that cleanse gently and leave skin soft and even.", 1),
  category("face", "Face care", "Creams · Serums · Cleansers", "Light daily care for a clear, bright and balanced face.", 2),
  category("body", "Body care", "Creams · Butters · Scrubs · Oils", "Rich body care for deep moisture and a healthy glow.", 3),
  category("lips", "Lip care", "Scrubs · Balms · Oils", "Soft, smooth lips with gentle scrubs and nourishing balms.", 4),
  category("hair", "Hair care", "Oils · Butters · Treatments", "Nourishing care for healthy, soft and strong hair.", 5),
  category("sets", "Gift sets", "Bundles · Routines", "Ready made routines and gift boxes at a better price.", 6),
];

let order = 0;
const price = (
  categorySlug: string,
  name: string,
  naira: number | [number, number],
  pricing: Pricing = "fixed",
  note?: string,
): PriceItem => ({
  id: `p-${categorySlug}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  categoryId: `cat-${categorySlug}`,
  name,
  note,
  pricing: Array.isArray(naira) ? "range" : pricing,
  priceKobo: (Array.isArray(naira) ? naira[0] : naira) * 100,
  priceMaxKobo: Array.isArray(naira) ? naira[1] * 100 : undefined,
  showPrice: true,
  visible: true,
  bookable: true,
  sortOrder: ++order,
});

export const priceList: PriceItem[] = [
  price("soaps", "Turmeric glow soap", 3500),
  price("soaps", "Kojic and papaya soap", 4000),
  price("soaps", "African black soap", 3000),
  price("soaps", "Charcoal clarifying soap", 3500),
  price("face", "Vitamin C face cream", 8500),
  price("face", "Brightening face serum", 9000),
  price("face", "Gentle face wash", 6000),
  price("body", "Glow body cream", 12000),
  price("body", "Whipped shea body butter", 10000),
  price("body", "Exfoliating body scrub", 7500),
  price("body", "Glow body oil", 6500),
  price("lips", "Lip scrub", 2500),
  price("lips", "Lip balm", 2000),
  price("lips", "Lip oil", 3000),
  price("hair", "Growth hair oil", 5000),
  price("hair", "Whipped hair butter", 6000),
  price("hair", "Leave-in conditioner", 5500),
  price("sets", "Glow starter set", 25000, "fixed", "Soap, body cream and lip scrub"),
  price("sets", "Face care set", 22000, "fixed", "Face wash, serum and face cream"),
];

/** The cheapest visible, priced product in a category (the card's "from" price), or null. */
export function categoryFromKobo(categoryId: string, priceList: PriceItem[]) {
  const prices = priceList
    .filter((p) => p.categoryId === categoryId && p.visible && p.showPrice && p.priceKobo > 0)
    .map((p) => p.priceKobo);
  return prices.length ? Math.min(...prices) : null;
}

// Dummy reviews: she replaces them in the back office.
const review = (n: number, author: string, service: string, body: string): Review => ({
  id: `rv-${n}`,
  author,
  service,
  body,
  rating: 5,
  visible: true,
});

export const reviews: Review[] = [
  review(1, "Temi A.", "Turmeric glow soap", "My skin feels so soft since I started the glow soap."),
  review(2, "Bukola O.", "Glow body cream", "The body cream smells lovely and my skin stays moisturised all day."),
  review(3, "Chioma E.", "Glow starter set", "Ordered on WhatsApp and it arrived well packed."),
  review(4, "Aisha B.", "Lip scrub", "The lip scrub is my favourite."),
  review(5, "Funmi K.", "Face care set", "Easy to order and quick replies."),
];

/** Default alt text for result photos (editable per photo in the back office). */
export const resultAlt = {
  before: "Customer's skin before using De-citric",
  after: "Customer's skin after using De-citric",
};

export const story = {
  heading: "Made with care, for your glow.",
  /** Shown big on the story band, signed by the owner. DRAFT: owner to approve. */
  quote: "I made these for my own skin first.",
  values: [
    { title: "Handmade", body: "Soaps and creams made by hand, with care in every batch." },
    // `link` = words shown as a WhatsApp link, then `after`.
    { title: "Ask us anything", body: "Not sure what suits your skin?", link: "Message us", after: "and we will help you choose." },
  ],
};

export const experienceSteps = [
  {
    title: "Pick your products",
    body: "Add what you love to your cart. Not sure? Ask us on WhatsApp.",
  },
  {
    title: pickup.enabled ? "Choose pickup or delivery" : "Choose delivery",
    body: pickup.enabled
      ? `We deliver across Nigeria, or you pick up in ${pickup.area}.`
      : "We deliver across Nigeria.",
  },
  {
    title: "Pay by transfer",
    body: "Your order opens in WhatsApp. Pay and send your proof of payment.",
  },
  {
    title: "Glow",
    body: "Your order is packed with care, with simple tips on how to use it.",
  },
];

export const navLinks = [
  { href: "#services", label: "Collections" },
  { href: "#prices", label: "Shop" },
  { href: "#results", label: "Results" },
];
