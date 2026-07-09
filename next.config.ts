import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["accompany-ramble-another.ngrok-free.dev"],
  experimental: {
    taint: true,
    viewTransition: true,
  },
};

export default nextConfig;
