import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@lifeos/shared-types",
    "@lifeos/shared-utils",
    "@lifeos/shared-validation",
  ],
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
