import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Samostatný server pro Docker (záložní cesta mimo Vercel).
  output: "standalone",
  // „Přegenerovat demo data“ (app/demo-actions.ts) čte seed.sql za běhu – soubor musí být u serverových funkcí.
  outputFileTracingIncludes: {
    "/administrace": ["./seed.sql"],
    "/o-demu": ["./seed.sql"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
