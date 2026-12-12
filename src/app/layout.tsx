import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { Providers } from "@/components/providers";
import { metaDescription } from "@/content/copy";
import { getPriceList, getSettings } from "@/server/content";
import "./globals.css";

const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const [{ business }, priceList] = await Promise.all([getSettings(), getPriceList()]);
  return {
    metadataBase: new URL(business.url),
    title: {
      default: `${business.name} | Glow Soaps, Face & Body Creams, Lip & Hair Care`,
      template: `%s | ${business.name}`,
    },
    description: metaDescription(priceList),
    applicationName: business.name,
    keywords: [
      "glow soap Nigeria",
      "turmeric soap Nigeria",
      "face cream Nigeria",
      "body cream Nigeria",
      "lip scrub Nigeria",
      "hair oil Nigeria",
      "hair care products Nigeria",
      "skincare Ibadan",
      "buy skincare online Nigeria",
      "skincare delivery Nigeria",
    ],
    alternates: { canonical: "/" },
    openGraph: {
      title: `${business.name} | Glow soaps, face & body creams, lip & hair care`,
      description: business.description,
      url: "/",
      siteName: business.name,
      locale: "en_NG",
      type: "website",
    },
    twitter: { card: "summary_large_image" },
    category: "beauty",
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfbf5" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1711" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fraunces.variable} ${inter.variable} antialiased`}
    >
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
