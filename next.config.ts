import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Keep Turbopack inside this repository even when a parent folder has its
  // own workspace file.
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
