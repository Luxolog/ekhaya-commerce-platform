import type { NextConfig } from 'next';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(isGitHubPages ? { output: 'export', basePath: '/ekhaya-commerce-platform' } : {}),
  trailingSlash: true,
  // Let the proxy preserve upstream canonical URLs for /hub and /pos.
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
