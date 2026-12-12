import type { MetadataRoute } from "next";
import { business } from "@/content/site";
import { getContentUpdatedAt } from "@/server/content";

/**
 * Home lastModified = her most recent content edit. Prerendered: the read is
 * "use cache" (tagged with the content tags), so admin saves refresh it.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const homeUpdated = await getContentUpdatedAt();
  return [{ url: business.url, lastModified: homeUpdated, changeFrequency: "weekly", priority: 1 }];
}
