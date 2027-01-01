import brand from '../brand.json';
import type { Metadata } from 'next';

export const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL || brand.website;
export const mcpEndpoint = (process.env.NEXT_PUBLIC_MCP_URL || `${brand.website}/mcp`).replace(/\/$/, '');
export const mcpRepository = process.env.NEXT_PUBLIC_MCP_REPOSITORY_URL || brand.mcpRepository;
export const websiteRepository = process.env.NEXT_PUBLIC_REPOSITORY_URL || brand.websiteRepository;

export function contentMetadata(title: string, description: string, canonical: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, siteName: brand.name, type: 'website', images: ['/brand/artulo-social.png'] },
    twitter: { card: 'summary_large_image', title, description, images: ['/brand/artulo-social.png'] },
  };
}

export type SearchParams = Record<string, string | string[] | undefined>;

export function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) || '';
}
