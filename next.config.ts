import type { NextConfig } from 'next';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  output: 'export',
  trailingSlash: true,
  ...(isGitHubPages ? { basePath: '/ekhaya-commerce-platform' } : {}),
  images: { unoptimized: true },
};

export default nextConfig;
