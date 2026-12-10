import type { NextConfig } from 'next';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';
const posOrigin = (process.env.EKHAYA_POS_ORIGIN ?? 'https://ekhaya-pos.vercel.app').replace(/\/$/, '');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(isGitHubPages ? { output: 'export', basePath: '/ekhaya-commerce-platform' } : {}),
  trailingSlash: true,
  images: { unoptimized: true },
  ...(!isGitHubPages
    ? {
        async rewrites() {
          return [
            { source: '/pos', destination: `${posOrigin}/pos` },
            { source: '/pos/:path*', destination: `${posOrigin}/pos/:path*` }
          ];
        }
      }
    : {})
};

export default nextConfig;
