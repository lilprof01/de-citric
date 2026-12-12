import Link from "next/link";

/** Centered card for sign-in and set-password, no admin menu. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-12">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <Link href="/" className="font-display text-3xl tracking-wide">
          De-citric
        </Link>
        {children}
      </div>
    </main>
  );
}
