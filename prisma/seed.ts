/**
 * Seeds the database from src/content/site.ts (the same content the live site shows).
 * Create-only: existing rows are never overwritten, so re-running it after she has
 * edited content in the back office is safe. Run: `pnpm db:seed`.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { business, categories, gallery, payment, priceList, reviews } from "../src/content/site";

try {
  process.loadEnvFile(".env.local");
} catch {}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

function minutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

async function main() {
  await prisma.businessSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: business.name,
      shortName: business.shortName,
      tagline: business.tagline,
      description: business.description,
      owner: business.owner,
      ownerAlias: business.ownerAlias,
      phoneDisplay: business.phoneDisplay,
      phoneE164: business.phoneE164,
      whatsapp: business.whatsapp,
      email: business.email,
      instagram: business.instagram,
      instagramHandle: business.instagramHandle,
      tiktok: business.tiktok,
      tiktokHandle: business.tiktokHandle,
      tiktokLikes: business.tiktokLikes,
      addressLines: business.addressLines,
      mapQuery: business.mapQuery,
      lat: business.geo.lat,
      lng: business.geo.lng,
      mapUrl: business.mapUrl,
      areaServed: business.areaServed,
      bankName: payment.bankName,
      accountNumber: payment.accountNumber,
      accountName: payment.accountName,
    },
  });

  // Open every day, same hours (site.ts business.opens / closes).
  for (let weekday = 0; weekday < 7; weekday += 1) {
    await prisma.openingHours.upsert({
      where: { weekday },
      update: {},
      create: { weekday, opensMin: minutes(business.opens), closesMin: minutes(business.closes) },
    });
  }

  // Category images are ImageSlot keys `category:<slug>`, not a column.
  for (const c of categories) {
    await prisma.category.upsert({
      where: { id: c.id },
      update: {},
      create: {
        id: c.id,
        slug: c.slug,
        name: c.name,
        tagline: c.tagline,
        description: c.description,
        showPrice: c.showPrice,
        visible: c.visible,
        sortOrder: c.sortOrder,
      },
    });
  }

  for (const p of priceList) {
    await prisma.priceItem.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id,
        categoryId: p.categoryId,
        name: p.name,
        note: p.note ?? null,
        pricing: p.pricing,
        priceKobo: p.priceKobo,
        priceMaxKobo: p.priceMaxKobo ?? null,
        showPrice: p.showPrice,
        visible: p.visible,
        bookable: p.bookable,
        sortOrder: p.sortOrder,
      },
    });
  }

  for (const [i, r] of reviews.entries()) {
    await prisma.review.upsert({
      where: { id: r.id },
      update: {},
      create: {
        id: r.id,
        source: "ADMIN",
        status: r.visible ? "APPROVED" : "REJECTED",
        author: r.author,
        service: r.service,
        body: r.body,
        rating: r.rating,
        sortOrder: i + 1,
      },
    });
  }

  // Gallery captions. No asset and no alt = bundled default photo + alt (src/content/images.ts).
  for (const [i, g] of gallery.entries()) {
    const key = `gallery-${i + 1}`;
    await prisma.imageSlot.upsert({ where: { key }, update: {}, create: { key, label: g.label } });
  }

  const counts = {
    categories: await prisma.category.count(),
    priceItems: await prisma.priceItem.count(),
    reviews: await prisma.review.count(),
    imageSlots: await prisma.imageSlot.count(),
    openingHours: await prisma.openingHours.count(),
  };
  console.log("Seeded:", counts);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
