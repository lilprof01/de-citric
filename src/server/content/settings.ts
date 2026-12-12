import "server-only";
import { cacheTag } from "next/cache";
import {
  booking as siteBooking,
  business as siteBusiness,
  payment as sitePayment,
  type BookingRules,
  type Business,
  type DayHours,
  type Payment,
} from "@/content/site";
import { toMinutes } from "@/lib/hours";
import { getDb } from "@/server/db";
import { contentTags, readOrFallback } from "./cache";

/** Business info without the hours fields, which come from OpeningHours. */
export type SettingsContent = {
  business: Omit<Business, "hours" | "opens" | "closes">;
  payment: Payment;
  /** Start times come from OpeningHours: see getBookingSettings() in index.ts. */
  booking: BookingRules;
};

function settingsFallback(): SettingsContent {
  // hours / opens / closes ride along but getBusiness() replaces them from OpeningHours.
  return { business: siteBusiness, payment: sitePayment, booking: siteBooking };
}

/** BusinessSettings singleton (id 1). `notifyEmail` is never selected: it is not public. */
export async function getSettings(): Promise<SettingsContent> {
  "use cache";
  cacheTag(contentTags.settings);

  return readOrFallback(
    "settings",
    async () => {
      const row = await getDb().businessSettings.findUnique({
        where: { id: 1 },
        omit: { notifyEmail: true, updatedAt: true },
      });
      if (!row) return null;
      return {
        business: {
          name: row.name,
          // The canonical origin is not editable: it must match the Vercel domain.
          url: siteBusiness.url,
          shortName: row.shortName,
          owner: row.owner,
          ownerAlias: row.ownerAlias,
          description: row.description,
          phoneDisplay: row.phoneDisplay,
          phoneE164: row.phoneE164,
          whatsapp: row.whatsapp,
          email: row.email,
          instagram: row.instagram,
          instagramHandle: row.instagramHandle,
          tiktok: row.tiktok,
          tiktokHandle: row.tiktokHandle,
          addressLines: row.addressLines,
          mapQuery: row.mapQuery,
          geo: { lat: row.lat, lng: row.lng },
          mapUrl: row.mapUrl,
          tiktokLikes: row.tiktokLikes,
          tagline: row.tagline,
          areaServed: row.areaServed,
          googleBusinessUrl: row.googleBusinessUrl,
        },
        payment: {
          bankName: row.bankName,
          accountNumber: row.accountNumber,
          accountName: row.accountName,
        },
        booking: { timeZone: siteBooking.timeZone },
      };
    },
    settingsFallback,
  );
}

/** Same hours every day, from site.ts `business.opens` / `business.closes`. */
function hoursFallback(): DayHours[] {
  return Array.from({ length: 7 }, (_, weekday) => ({
    weekday,
    opensMin: toMinutes(siteBusiness.opens),
    closesMin: toMinutes(siteBusiness.closes),
    closed: false,
  }));
}

export async function getOpeningHours(): Promise<DayHours[]> {
  "use cache";
  cacheTag(contentTags.hours);

  return readOrFallback(
    "hours",
    async () => {
      const rows = await getDb().openingHours.findMany({ orderBy: { weekday: "asc" }, omit: { updatedAt: true } });
      return rows.length > 0 ? rows : null;
    },
    hoursFallback,
  );
}
