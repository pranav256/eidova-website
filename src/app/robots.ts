import type { MetadataRoute } from 'next';
import { siteOrigin } from '../migration/metadata';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/?specimen='],
    },
    sitemap: siteOrigin.replace(/\/$/, '') + '/sitemap.xml',
  };
}
