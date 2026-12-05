import type { NextConfig } from 'next'

const isDev = process.env.NODE_ENV === 'development'

const nextConfig: NextConfig = {
  // Static export in production so the Go backend (`./mela -web ../web/dist`)
  // and offline PWA service worker serve everything without a Node server.
  output: isDev ? undefined : 'export',
  images: {
    unoptimized: true,
  },
  ...(isDev
    ? {
        async rewrites() {
          return [
            {
              source: '/api/:path*',
              destination: 'http://localhost:8080/api/:path*',
            },
          ]
        },
      }
    : {}),
}

export default nextConfig
