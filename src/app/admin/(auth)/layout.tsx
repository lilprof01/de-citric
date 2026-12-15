import Link from "next/link";
import { Logo } from "@/components/logo";

/** Centered card for sign-in and set-password, no admin menu. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-12">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <Link href="/" aria-label="De-citric home" className="self-start text-forest dark:text-cream">
          <Logo className="h-20 w-auto" />
        </Link>
        {children}
      </div>
    </main>
  );
}
