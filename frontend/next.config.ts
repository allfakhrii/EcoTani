import path from 'path';
import type { NextConfig } from 'next';

const backendUrl = (process.env.BACKEND_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');

const nextConfig: NextConfig = {
  allowedDevOrigins: ['192.168.100.13', '192.168.1.116'],
  turbopack: {
    root: path.resolve(__dirname),
  },
  async rewrites() {
    return [
      {
        source: '/api/geospatial/:path*',
        destination: `${backendUrl}/api/geospatial/:path*`,
      },
      {
        source: '/api/lands/:path*',
        destination: `${backendUrl}/api/lands/:path*`,
      },
      {
        source: '/api/model/:path*',
        destination: `${backendUrl}/api/model/:path*`,
      },
    ];
  },
};

export default nextConfig;
