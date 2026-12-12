/**
 * Creates (or recovers) a SUPER_ADMIN and prints a one-time link to set the password.
 * No password ever passes through the terminal or shell history.
 *
 *   pnpm admin:create --email owner@example.com --name "Owner Name" [--url https://www.decitric.com.ng]
 *
 * New email → creates the account and prints an invite link (24 hours).
 * Existing email → makes it SUPER_ADMIN, turns it on, and prints a reset link (1 hour,
 * or 24 if no password was ever set). Uses DATABASE_URL from .env.local (or the shell).
 */
import { createHash, randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

try {
  process.loadEnvFile(".env.local");
} catch {}

const { values } = parseArgs({
  options: {
    email: { type: "string" },
    name: { type: "string" },
    url: { type: "string", default: "http://localhost:3110" },
  },
});

const email = values.email?.trim().toLowerCase();
const name = values.name?.trim();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Usage: pnpm admin:create --email you@example.com --name "Your Name" [--url https://…]');
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set (put it in .env.local).");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing && !name) {
    throw new Error('New account: pass --name "Their Name" too.');
  }

  const user = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        // Signs out any existing sessions for this account.
        data: { role: "SUPER_ADMIN", active: true, sessionVersion: { increment: 1 }, ...(name ? { name } : {}) },
      })
    : await prisma.user.create({ data: { email: email!, name: name!, role: "SUPER_ADMIN" } });

  const kind = user.passwordHash ? "RESET" : "INVITE";
  const ttlSeconds = kind === "INVITE" ? 24 * 60 * 60 : 60 * 60;
  const token = randomBytes(32).toString("base64url");
  await prisma.$transaction([
    prisma.authToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.authToken.create({
      data: {
        userId: user.id,
        kind,
        tokenHash: createHash("sha256").update(token).digest("hex"),
        expiresAt: new Date(Date.now() + ttlSeconds * 1000),
      },
    }),
  ]);
  await prisma.activityLog.create({
    data: { userId: null, action: existing ? "script.superadmin.recover" : "script.superadmin.create", entity: "User", entityId: user.id },
  });

  const base = values.url!.replace(/\/+$/, "");
  console.log(`\n${existing ? "Updated" : "Created"} SUPER_ADMIN ${user.name} <${user.email}>.`);
  console.log(`Open this link to set the password (works once, ${kind === "INVITE" ? "24 hours" : "1 hour"}):\n`);
  console.log(`${base}/admin/set-password?token=${token}\n`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
