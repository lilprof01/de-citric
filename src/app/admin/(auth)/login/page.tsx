import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";
import { Skeleton } from "@/components/admin/skeleton";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl">Sign in</h1>
        <p className="text-[15px] text-muted">Studio team only.</p>
      </div>
      {/* The form reads ?next=, a request value, so it streams in behind a skeleton. */}
      <Suspense
        fallback={
          <div className="flex flex-col gap-5">
            <Skeleton className="h-[74px]" />
            <Skeleton className="h-[74px]" />
            <Skeleton className="h-12" />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </>
  );
}
