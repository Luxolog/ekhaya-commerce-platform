import type { NextConfig } from 'next';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(isGitHubPages ? { output: 'export', basePath: '/ekhaya-commerce-platform' } : {}),
  trailingSlash: true,
  images: { unoptimized: true },
  async rewrites() {
    if (isGitHubPages) return [];
    return [
      { source: "/hub", destination: "https://ekhaya-ecommerce.vercel.app/hub" },
      { source: "/hub/", destination: "https://ekhaya-ecommerce.vercel.app/hub/" },
      { source: "/hub/:path*", destination: "https://ekhaya-ecommerce.vercel.app/hub/:path*" },
      { source: "/pos", destination: "https://ekhaya-pos.vercel.app/pos" },
      { source: "/pos/", destination: "https://ekhaya-pos.vercel.app/pos/" },
      { source: "/pos/:path*", destination: "https://ekhaya-pos.vercel.app/pos/:path*" },
      { source: "/solutions", destination: "/services/" },
      { source: "/solutions/:path*", destination: "/services/:path*" },
    ];
  },
};

export default nextConfig;
