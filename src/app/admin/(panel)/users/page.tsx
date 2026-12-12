import type { Metadata } from "next";
import { CreateUserForm, UserRowActions } from "@/components/admin/users";
import { labelClass } from "@/components/admin/styles";
import { roleLabel } from "@/lib/roles";
import { MANAGERS, requireRole } from "@/server/auth/session";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "Team" };

const dateFormat = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Lagos",
});

export default async function UsersPage() {
  const me = await requireRole(MANAGERS, "/admin/users");
  const users = await getDb().user.findMany({
    orderBy: [{ active: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      lastLoginAt: true,
      passwordHash: true,
    },
  });

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl md:text-5xl">Team</h1>
        <p className="text-[15px] text-muted">
          Everyone who can sign in. Staff only see bookings.
        </p>
      </div>

      <ul className="flex flex-col divide-y divide-line border-y border-line">
        {users.map((u) => {
          const isMe = u.id === me.id;
          const editable = !isMe && (me.role === "SUPER_ADMIN" || u.role !== "SUPER_ADMIN");
          const status = !u.active
            ? "Turned off"
            : !u.passwordHash
              ? "Invite not accepted yet"
              : u.lastLoginAt
                ? `Last signed in ${dateFormat.format(u.lastLoginAt)}`
                : "Never signed in";
          return (
            <li key={u.id} className="flex flex-col gap-4 py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className={u.active ? "text-[16px]" : "text-[16px] text-muted line-through"}>
                  {u.name} {isMe && <span className="text-muted">(you)</span>}
                </p>
                <p className="text-[14px] text-muted">{roleLabel[u.role]}</p>
              </div>
              <p className="-mt-3 text-[14px] break-all text-muted">
                {u.email} · {status}
              </p>
              {editable && (
                <UserRowActions
                  user={{ id: u.id, name: u.name, role: u.role, active: u.active }}
                  canAssignSuper={me.role === "SUPER_ADMIN"}
                  hasPassword={Boolean(u.passwordHash)}
                />
              )}
            </li>
          );
        })}
      </ul>

      <section className="flex max-w-md flex-col gap-5">
        <h2 className={labelClass}>ADD SOMEONE</h2>
        <CreateUserForm canAssignSuper={me.role === "SUPER_ADMIN"} />
      </section>
    </div>
  );
}
