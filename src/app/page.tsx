import { CartProvider } from "@/components/cart/cart-provider";
import { Experience } from "@/components/site/experience";
import { Faq } from "@/components/site/faq";
import { FloatingWhatsApp } from "@/components/site/floating-whatsapp";
import { Gallery } from "@/components/site/gallery";
import { Hero } from "@/components/site/hero";
import { Marquee } from "@/components/site/marquee";
import { Prices } from "@/components/site/prices";
import { Reviews } from "@/components/site/reviews";
import { ScrollToTop } from "@/components/site/scroll-to-top";
import { Services } from "@/components/site/services";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { Story } from "@/components/site/story";
import { faqList } from "@/content/copy";
import { homeJsonLd } from "@/lib/structured-data";
import { getSiteContent } from "@/server/content";

/** Prerendered: every read in getSiteContent is "use cache" (DB, or site.ts on failure). */
export default async function Home() {
  const content = await getSiteContent();
  const { business, payment, priceList, categories, images, openingHours } = content;
  const jsonLd = JSON.stringify(homeJsonLd(content)).replace(/</g, "\\u003c");

  return (
    <CartProvider
      content={{ payment, priceList, openingHours, whatsapp: business.whatsapp, shopName: business.shortName }}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <SiteHeader name={business.name} instagram={business.instagram} tiktok={business.tiktok} />
      <main>
        <Hero
          tagline={business.tagline}
          image={images.hero}
          range={categories.filter((c) => c.visible).sort((a, b) => a.sortOrder - b.sortOrder).map((c) => c.name)}
        />
        <Marquee categories={categories} />
        <Services categories={categories} priceList={priceList} />
        <Story business={business} images={[images["story-1"], images["story-2"]]} />
        <Experience />
        <Gallery
          gallery={content.gallery}
          instagram={business.instagram}
          instagramHandle={business.instagramHandle}
        />
        <Prices categories={categories} priceList={priceList} whatsapp={business.whatsapp} />
        <Reviews
          reviews={content.reviews}
          tiktokHandle={business.tiktokHandle}
        />
        <Faq faqs={faqList(content)} />
      </main>
      <SiteFooter business={business} />
      <FloatingWhatsApp whatsapp={business.whatsapp} />
      <ScrollToTop />
    </CartProvider>
  );
}
