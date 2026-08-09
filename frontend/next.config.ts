import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === 'production';

const nextConfig: NextConfig = {
  output: 'export',
  basePath: isProd ? '/poultry-feed-optimizer' : '',
  images: {
    unoptimized: true,
  },
  // API proxy rewrites only work in dev mode (not in static export)
  ...(!isProd && {
    async rewrites() {
      return [
        {
          source: '/api/:path*',
          destination: 'http://localhost:8000/:path*',
        },
      ];
    },
  }),
};

export default nextConfig;
