// Runs `drizzle-kit migrate` only when a direct Neon connection string is
// available. Lets the same build command work locally (no DB), in Vercel
// Preview (Neon branch per deployment) and in Production.
import { spawnSync } from "node:child_process";

if (!process.env.DATABASE_URL_UNPOOLED) {
  console.log("[migrate] DATABASE_URL_UNPOOLED not set; skipping migrations.");
  process.exit(0);
}

const result = spawnSync("npx", ["drizzle-kit", "migrate"], { stdio: "inherit" });
process.exit(result.status ?? 1);
