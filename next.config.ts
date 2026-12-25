import type { NextConfig } from "next";
import createBundleAnalyzer from "@next/bundle-analyzer";
import { headers } from "./config/next/headers.js";
import images from "./config/next/images.js";

const withBundleAnalyzer = createBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  reactStrictMode: true,
  compress: true,
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  headers,
  images,
};

export default withBundleAnalyzer(nextConfig);
