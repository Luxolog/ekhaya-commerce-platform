import type { NextConfig } from 'next';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(isGitHubPages ? { output: 'export', basePath: '/ekhaya-commerce-platform' } : {}),
  trailingSlash: true,
  // External apps own their own base paths. Preserve the incoming path when proxying.
  skipTrailingSlashRedirect: true,
  images: { unoptimized: true },
  async rewrites() {
    if (isGitHubPages) return [];

    const rewrites = [];

    if (process.env.EKHAYA_HUB_ORIGIN) {
      rewrites.push(
        { source: '/hub', destination: `${process.env.EKHAYA_HUB_ORIGIN}/hub` },
        { source: '/hub/:path*', destination: `${process.env.EKHAYA_HUB_ORIGIN}/hub/:path*` },
      );
    }

    if (process.env.EKHAYA_POS_ORIGIN) {
      rewrites.push(
        { source: '/pos', destination: `${process.env.EKHAYA_POS_ORIGIN}/pos` },
        { source: '/pos/:path*', destination: `${process.env.EKHAYA_POS_ORIGIN}/pos/:path*` },
      );
    }

    return [
      ...rewrites,
      { source: '/solutions', destination: '/services/' },
      { source: '/solutions/:path*', destination: '/services/:path*' },
    ];
  },
};

export default nextConfig;
