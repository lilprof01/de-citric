import Link from "next/link";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/nav";
import { Skeleton } from "@/components/admin/skeleton";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ANY_ROLE, requireRole } from "@/server/auth/session";

/**
 * The frame (brand, theme toggle) is static and shows at once; the role-based menu and
 * the page read the session, so they stream in behind skeletons. Pages still call
 * requireRole() themselves: a layout is not a security boundary.
 */
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="flex flex-col gap-6 border-b border-line bg-surface px-5 py-4 md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:border-r md:border-b-0 md:py-8">
        <div className="flex items-center justify-between">
          <Link href="/admin" aria-label="De-citric admin overview" className="text-forest dark:text-cream">
            <Logo className="h-12 w-auto md:h-16" />
          </Link>
          <ThemeToggle />
        </div>
        <Suspense fallback={<NavSkeleton />}>
          <Nav />
        </Suspense>
      </aside>
      <main className="min-w-0 flex-1 px-5 py-8 md:px-10 md:py-10">
        <div className="mx-auto max-w-4xl">
          <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
        </div>
      </main>
    </div>
  );
}

async function Nav() {
  const user = await requireRole(ANY_ROLE);
  return <AdminNav name={user.name} role={user.role} />;
}

function NavSkeleton() {
  return (
    <div className="flex gap-2 md:flex-col">
      <Skeleton className="h-10 w-24 md:w-full" />
      <Skeleton className="h-10 w-24 md:w-full" />
      <Skeleton className="h-10 w-24 md:w-full" />
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-5 w-72" />
      <Skeleton className="h-40" />
    </div>
  );
}
