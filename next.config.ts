import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  basePath: '/nhh-asm-screen',
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
