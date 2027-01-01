import type { NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants.js';
import { resolve } from 'node:path';
import brand from './src/brand.json';

const mcpOrigin = (process.env.MCP_PROXY_ORIGIN || brand.website).replace(/\/$/, '');

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  async rewrites() {
    return [
      { source: '/mcp', destination: `${mcpOrigin}/mcp` },
      { source: '/server.json', destination: `${mcpOrigin}/server.json` },
      { source: '/api/catalog', destination: `${mcpOrigin}/api/catalog` },
      { source: '/api/resources/:path*', destination: `${mcpOrigin}/api/resources/:path*` },
      { source: '/api/resource-previews/:path*', destination: `${mcpOrigin}/api/resource-previews/:path*` },
      { source: '/api/design-systems/:id/design.md', destination: `${mcpOrigin}/api/design-systems/:id/design.md` },
      { source: '/registry/:path*', destination: `${mcpOrigin}/registry/:path*` },
    ];
  },
  async redirects() {
    return [
      { source: '/favicon.ico', destination: '/brand/artulo-icon-32.png', permanent: true },
      { source: '/logo.svg', destination: brand.icon, permanent: true },
      { source: '/social.png', destination: '/brand/artulo-social.png', permanent: true },
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/docs/index.html', destination: '/docs', permanent: true },
      { source: '/resources/index.html', destination: '/resources', permanent: true },
      { source: '/playground/index.html', destination: '/playground', permanent: true },
    ];
  },
  async headers() {
    return [
      { source: '/:path*', headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ] },
      { source: '/theme-assets/:id/:revision([a-f0-9]{64})/:path*', headers: [
        { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
      ] },
      { source: '/theme-assets/:id/:revision([a-f0-9]{64})/source/:path*', headers: [
        { key: 'Content-Security-Policy', value: "sandbox allow-scripts allow-forms allow-downloads; default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; connect-src 'none'; form-action 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'" },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'Access-Control-Allow-Origin', value: '*' },
      ] },
      { source: '/theme-assets/:id/manifest.json', headers: [
        { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
      ] },
    ];
  },
};

async function config(phase: string): Promise<NextConfig> {
  if (phase !== PHASE_PRODUCTION_BUILD) return nextConfig;
  const { require: load } = await import('tsx/cjs/api');
  const { catalogTraceFiles }: typeof import('./scripts/catalog-trace') = load('./scripts/catalog-trace.ts', resolve('next.config.ts'));
  const files = catalogTraceFiles();
  return {
    ...nextConfig,
    outputFileTracingIncludes: {
      '/themes/\\[id\\]': files,
      '/themes/\\[id\\]/source': files,
      '/docs': files,
      '/playground': files,
    },
  };
}

// Policy checks also import the route definitions directly.
export default Object.assign(config, nextConfig);
