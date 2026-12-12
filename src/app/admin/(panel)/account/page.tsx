import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/admin/change-password-form";
import { buttonClass, labelClass } from "@/components/admin/styles";
import { SignOutButton } from "@/components/admin/sign-out";
import { roleLabel } from "@/lib/roles";
import { ANY_ROLE, requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireRole(ANY_ROLE, "/admin/account");

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl md:text-5xl">Account</h1>
        <p className="text-[15px] text-muted">
          {user.name} · {user.email} · {roleLabel[user.role]}
        </p>
      </div>

      <section className="flex max-w-md flex-col gap-5">
        <h2 className={labelClass}>CHANGE PASSWORD</h2>
        <ChangePasswordForm email={user.email} />
      </section>

      <SignOutButton className={`${buttonClass.quiet} self-start`}>SIGN OUT</SignOutButton>
    </div>
  );
}
