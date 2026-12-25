import type { NextConfig } from "next";

// Two builds from one codebase:
//  - default: a server-rendered app talking to the Express API.
//  - NEXT_PUBLIC_STATIC_EXPORT=1: a read-only static snapshot for GitHub
//    Pages, with the data baked in from frontend/public/data (see
//    backend/scripts/snapshot.ts) and served under NEXT_PUBLIC_BASE_PATH.
const isStatic = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

// Set by scripts/local.mjs, so that a phone can use the site through one address.
const apiOrigin = process.env.API_ORIGIN;
const allowedDevOrigins = process.env.ALLOWED_DEV_ORIGINS?.split(",").filter(Boolean) ?? [];

const nextConfig: NextConfig = {
  // Otherwise "next dev" adds upgrade reminders to AGENTS.md, leaving a change to commit.
  experimental: { agentUpgrade: false },
  ...(isStatic
    ? {
        output: "export",
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
  ...(basePath ? { basePath } : {}),
  ...(allowedDevOrigins.length ? { allowedDevOrigins } : {}),
  ...(apiOrigin && !isStatic
    ? {
        rewrites: async () => [{ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` }],
        // Next's own badge sits on top of the first tab on a phone.
        devIndicators: false as const,
      }
    : {}),
};

export default nextConfig;
