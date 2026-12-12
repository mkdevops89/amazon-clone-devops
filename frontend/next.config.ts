import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  rewrites() {
    const tradeflowApi = process.env.TRADEFLOW_API_URL;
    return Promise.resolve(tradeflowApi ? [
      { source: "/api/tradeflow/:path*", destination: `${tradeflowApi}/api/tradeflow/:path*` },
    ] : []);
  },
};

export default nextConfig;
