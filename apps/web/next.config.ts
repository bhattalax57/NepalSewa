import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  // Cache Components are not yet fully supported by OpenNext on Cloudflare (Dec 2026),
  // so pages use classic static generation (SSG) with on-demand revalidation instead.
  poweredByHeader: false,
  images: { unoptimized: true },
  // English lives at the root, Nepali under /ne. Pages are built under app/[lang].
  // Config rewrites are used instead of proxy.ts because Node.js middleware is
  // still experimental on Cloudflare.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/en" },
        { source: "/:path((?!ne(?:/|$)|en(?:/|$)|admin(?:/|$)|_next/|api/|brand/|favicon\\.ico$|robots\\.txt$|sitemap\\.xml$).*)", destination: "/en/:path" },
      ],
    };
  },
  async redirects() {
    return [
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path*", destination: "/:path*", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;

// Gives `next dev` access to Cloudflare bindings (D1, R2, KV) through wrangler.
initOpenNextCloudflareForDev();
