import type { NextConfig } from 'next';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';
const hubOrigin = process.env.EKHAYA_HUB_ORIGIN || 'https://ekhaya-ecommerce.vercel.app';
const posOrigin = process.env.EKHAYA_POS_ORIGIN || 'https://ekhaya-pos.vercel.app';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(isGitHubPages ? { output: 'export', basePath: '/ekhaya-commerce-platform' } : {}),
  trailingSlash: true,
  images: { unoptimized: true },
  async rewrites() {
    if (isGitHubPages) return [];
    return [
      { source: '/hub', destination: `${hubOrigin}/hub` },
      { source: '/hub/', destination: `${hubOrigin}/hub/` },
      { source: '/hub/:path*', destination: `${hubOrigin}/hub/:path*` },
      { source: '/pos', destination: `${posOrigin}/pos` },
      { source: '/pos/', destination: `${posOrigin}/pos/` },
      { source: '/pos/:path*', destination: `${posOrigin}/pos/:path*` },
      { source: '/solutions', destination: '/services/' },
      { source: '/solutions/:path*', destination: '/services/:path*' },
    ];
  },
};

export default nextConfig;
