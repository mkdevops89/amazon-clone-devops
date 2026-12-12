import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    const tradeflowApi = process.env.TRADEFLOW_API_URL;
    return tradeflowApi ? [
      { source: "/api/tradeflow/:path*", destination: `${tradeflowApi}/api/tradeflow/:path*` },
    ] : [];
  },
};

export default nextConfig;
