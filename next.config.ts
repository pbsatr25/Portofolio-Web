import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Dev only: lets a phone on the same Wi-Fi (http://192.168.x.x:3000) load dev chunks; without it React never hydrates.
  allowedDevOrigins: ["192.168.*.*"],
  cacheComponents: true,
  // AVIF first (WebP for browsers without it): the hero poster 62 -> 32 KB and the About photo 83 -> 57 KB, both
  // fetched before the hero paints; Next scales the quality to match WebP's. Slower only on an image's first encode.
  images: { formats: ["image/avif", "image/webp"] },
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
