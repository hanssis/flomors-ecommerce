import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Product photos will come from the commerce backend / CDN later.
  images: { remotePatterns: [{ protocol: "https", hostname: "**" }] },
};

export default nextConfig;
