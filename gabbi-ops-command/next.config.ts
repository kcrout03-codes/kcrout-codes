import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Local-only PGlite fallback (see src/db/index.ts) must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
