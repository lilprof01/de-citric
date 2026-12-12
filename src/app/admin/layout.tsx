import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | De-citric admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-dvh bg-bg text-ink">{children}</div>;
}
