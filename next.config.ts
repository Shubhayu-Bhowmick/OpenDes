import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // Files read at runtime that the build can't see being used:
  // design knowledge (skills/*.md) and Tailwind's stylesheets, which
  // compile() loads through `@import "tailwindcss"`. Without these, Vercel
  // ships tailwindcss/package.json but not index.css, theme.css and the rest.
  outputFileTracingIncludes: {
    "/api/sites/**": ["./skills/**/*.md", "./node_modules/tailwindcss/*.css"],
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
