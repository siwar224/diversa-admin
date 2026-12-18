import type { NextConfig } from "next";
import { apiBasePaths } from "./src/lib/api/paths";
import { readApiOrigin } from "./src/lib/api/config";

const config: NextConfig = {
  ...(process.env.DIVERSA_SMOKE === "1" && {
    distDir: ".next-smoke",
    typescript: { tsconfigPath: "tsconfig.smoke.json" },
  }),
  allowedDevOrigins: ["admin.localhost"],
  devIndicators: false,
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }];
  },
  async rewrites() {
    const origin = readApiOrigin(process.env.API_INTERNAL_URL);
    return Object.values(apiBasePaths).map((basePath) => ({
      source: `${basePath}/:path*`,
      destination: `${origin}${basePath}/:path*`,
    }));
  },
};

export default config;
