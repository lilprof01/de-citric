import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SetPasswordForm } from "@/components/admin/set-password-form";
import { Skeleton } from "@/components/admin/skeleton";
import { findUsableToken } from "@/server/auth/tokens";

export const metadata: Metadata = { title: "Set your password" };

export default function SetPasswordPage({ searchParams }: PageProps<"/admin/set-password">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-5">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-[74px]" />
          <Skeleton className="h-[74px]" />
          <Skeleton className="h-12" />
        </div>
      }
    >
      <SetPassword searchParams={searchParams} />
    </Suspense>
  );
}

async function SetPassword({ searchParams }: Pick<PageProps<"/admin/set-password">, "searchParams">) {
  const raw = (await searchParams).token;
  const token = typeof raw === "string" ? raw : "";
  const row = await findUsableToken(token);

  if (!row) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-display text-4xl">Link expired</h1>
        <p className="text-[15px] text-muted">
          This link has expired or was already used. Ask the studio owner for a new one.
        </p>
        <Link href="/admin/login" className="text-[14px] underline underline-offset-4">
          Go to sign in
        </Link>
      </div>
    );
  }

  const invite = row.kind === "INVITE";
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl">{invite ? `Welcome, ${row.user.name}` : "New password"}</h1>
        <p className="text-[15px] text-muted">
          {invite ? "Choose a password to finish setting up your account" : "Choose a new password"}{" "}
          for {row.user.email}.
        </p>
      </div>
      <SetPasswordForm token={token} email={row.user.email} />
    </>
  );
}
