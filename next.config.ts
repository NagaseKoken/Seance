import type { NextConfig } from 'next';

const ALL_PAGES_IN_ONE_WORKER = 10_000;
const SECONDS_FOR_SLOW_STATS = 300;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  staticPageGenerationTimeout: SECONDS_FOR_SLOW_STATS,
  experimental: {
    useCacheTimeout: SECONDS_FOR_SLOW_STATS,
    staticGenerationMinPagesPerWorker: ALL_PAGES_IN_ONE_WORKER,
  },
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'assets-bucket.deadlock-api.com', pathname: '/assets-api-res/**' }],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
