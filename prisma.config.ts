import { defineConfig } from "prisma/config";

try {
  process.loadEnvFile(".env.local");
} catch {}

// Lets `prisma generate` run without a database (CI, Vercel build before env is set).
const PLACEHOLDER_URL = "postgresql://postgres:postgres@localhost:5432/decitric";

const pooledUrl = process.env.DATABASE_URL ?? PLACEHOLDER_URL;
// Migrations need Neon's direct (non-pooled) host.
const directUrl = process.env.DIRECT_DATABASE_URL ?? pooledUrl.replace("-pooler.", ".");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: directUrl,
  },
});
