import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // The generator reads design knowledge from skills/*.md at runtime.
  outputFileTracingIncludes: {
    "/api/sites/**": ["./skills/**/*.md"],
  },
  // Tailwind's compiler ships native addons; load them from node_modules at runtime.
  serverExternalPackages: ["@tailwindcss/node", "@tailwindcss/oxide", "lightningcss"],
  partialPrefetching: true,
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
