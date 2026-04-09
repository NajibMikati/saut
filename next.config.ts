import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['ytsr', '@freetube/yt-comment-scraper'],

  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 86400,
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'images.pexels.com' },
      { protocol: 'https', hostname: 'ui-avatars.com' },
      { protocol: 'https', hostname: 'www.google.com' },
      { protocol: 'https', hostname: 'flagcdn.com' },
      { protocol: 'https', hostname: 'upload.wikimedia.org' },
      { protocol: 'https', hostname: 'icon.horse' },
      { protocol: 'https', hostname: 't2.gstatic.com' },
    ],
  },

  compress: true,

  experimental: {
    optimizePackageImports: [
      'lucide-react',
      'react-icons',
      '@visx/shape',
      '@visx/scale',
      '@visx/axis',
      '@visx/grid',
      '@visx/group',
      '@visx/tooltip',
      '@visx/event',
      '@visx/responsive',
      '@visx/curve',
      'framer-motion',
    ],
  },

  logging: {
    fetches: {
      fullUrl: true,
    },
  },
};

export default nextConfig;
