import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { cacheLife } from "next/cache";
import Link from "next/link";
/** A sub-page link (none yet; kept for future collection pages). */
type ServicePageLink = { slug: string; label: string; href: string };
import { navLinks, type Business } from "@/content/site";
import { whatsappLink } from "@/lib/utils";

/** Cached so the page stays prerendered (Cache Components forbids a bare new Date() there). */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export function SiteFooter({
  business,
  pages = [],
  home = true,
}: {
  business: Business;
  /** Visible service landing pages. */
  pages?: ServicePageLink[];
  /** false on other pages: section links point at the home page. */
  home?: boolean;
}) {
  return (
    <footer className="grain relative overflow-hidden bg-night pt-20 text-cream">
      <div className="container-luxe grid grid-cols-1 gap-12 pb-16 sm:grid-cols-2 lg:grid-cols-5">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Logo title={business.name} className="mb-3 h-[84px] w-auto self-start" />
          <span className="text-[11px] tracking-[0.3em] text-citrus uppercase">{business.tagline}</span>
          <p className="max-w-[360px] font-display text-3xl leading-snug">Skincare made with care, delivered across Nigeria.</p>
          <div className="flex gap-2">
            {[
              { href: business.instagram, label: "Instagram", Icon: InstagramIcon },
              { href: business.tiktok, label: "TikTok", Icon: TikTokIcon },
              { href: whatsappLink(business.whatsapp), label: "WhatsApp", Icon: WhatsAppIcon },
            ].map(({ href, label, Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener" aria-label={label} className="grid size-12 place-items-center rounded-full border border-white/15 transition-colors hover:border-citrus hover:text-citrus">
                <Icon className="size-5" />
              </a>
            ))}
          </div>
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-3 text-[14px] text-cream/70">
          <span className="mb-2 text-[11px] tracking-[0.25em] text-citrus">EXPLORE</span>
          {navLinks.map((l) => (
            <a key={l.href} href={(home ? "" : "/") + l.href} className="w-fit hover:text-citrus">{l.label}</a>
          ))}
        </nav>
        {pages.length > 0 && (
          <nav aria-label="Services" className="flex flex-col gap-3 text-[14px] text-cream/70">
            <span className="mb-2 text-[11px] tracking-[0.25em] text-citrus">SERVICES</span>
            {pages.map((p) => (
              <Link key={p.slug} href={p.href} className="w-fit hover:text-citrus">{p.label}</Link>
            ))}
          </nav>
        )}
        <div className="flex flex-col gap-3 text-[14px] text-cream/70">
          <span className="mb-2 text-[11px] tracking-[0.25em] text-citrus">CONTACT</span>
          <a href={`tel:${business.phoneE164}`} className="w-fit hover:text-citrus">{business.phoneDisplay}</a>
          {business.email && (
            <a href={`mailto:${business.email}`} className="w-fit hover:text-citrus">{business.email}</a>
          )}
          <span>{business.addressLines.slice(0, 2).join(", ")}</span>
        </div>
      </div>

      <div className="container-luxe" aria-hidden>
        <p className="select-none text-center font-display text-[clamp(3rem,15vw,15rem)] leading-[0.78] tracking-[0.04em] whitespace-nowrap text-cream/[0.06]">
          DE-CITRIC
        </p>
      </div>

      <div className="border-t border-white/10">
        <div className="container-luxe flex flex-col justify-between gap-2 py-6 text-[12px] text-cream/50 sm:flex-row">
          <span>© <CopyrightYear /> {business.name}. All rights reserved.</span>
          <span>{business.url.replace(/^https?:\/\/(www\.)?/, "")}</span>
        </div>
      </div>
    </footer>
  );
}
