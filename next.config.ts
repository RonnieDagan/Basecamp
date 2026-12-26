import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
    // Reopening a tab within this window is instant. Any save clears it, so the only thing
    // that can be briefly out of date is an edit made on another device.
    staleTimes: {
      dynamic: 60,
      static: 60,
    },
  },
};

export default nextConfig;
