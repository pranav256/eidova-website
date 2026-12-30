import type { MetadataRoute } from 'next';
import { getThemeCatalog, getThemeIds } from '../lib/theme-catalog';
import { siteOrigin } from '../migration/metadata';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOrigin.replace(/\/$/, '');
  const pageCount = getThemeCatalog().pageCount;
  const routes = ['/', '/foundations', '/components', '/themes', '/playground', '/resources', '/docs', '/setup', ...Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) => `/themes?page=${index + 2}`), ...getThemeIds().map(id => `/themes/${encodeURIComponent(id)}`)];
  return routes.map(path => ({ url: origin + path }));
}
