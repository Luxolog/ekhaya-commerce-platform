import type { NextConfig } from 'next';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(isGitHubPages ? { output: 'export', basePath: '/ekhaya-commerce-platform' } : {}),
  trailingSlash: true,
  // Platform traffic is routed by middleware so requests, APIs and assets stay
  // on the requested public path while being served by the correct app.
  skipTrailingSlashRedirect: true,
  images: { unoptimized: true },
  async rewrites() {
    if (isGitHubPages) return [];
    return [
      { source: '/solutions', destination: '/services/' },
      { source: '/solutions/:path*', destination: '/services/:path*' },
    ];
  },
};

export default nextConfig;
