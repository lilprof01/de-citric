import type { Role } from "@/generated/prisma/enums";

export const roleLabel: Record<Role, string> = {
  SUPER_ADMIN: "Super admin",
  ADMIN: "Admin",
  STAFF: "Staff",
};

export const roleDescription: Record<Role, string> = {
  SUPER_ADMIN: "Everything, including other super admins",
  ADMIN: "Everything except super admins",
  STAFF: "Bookings only",
};
