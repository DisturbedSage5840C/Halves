import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  // The e2e suite loads the dev server through 127.0.0.1, which Next otherwise
  // blocks as cross-origin and leaves the page unhydrated.
  allowedDevOrigins: ['127.0.0.1'],
  cacheComponents: true,
  partialPrefetching: true,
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
