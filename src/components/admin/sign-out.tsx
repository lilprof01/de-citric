import { LogOut } from "lucide-react";

/** Native form POST to /admin/logout (full page load, works without JS). */
export function SignOutButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <form method="post" action="/admin/logout">
      <button type="submit" className={className}>
        <LogOut className="size-4" /> {children}
      </button>
    </form>
  );
}
