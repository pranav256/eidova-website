import type { SiteTheme } from '../site-theme/types';

export const THEME_PAGE_SIZE = 24;

export type ThemeKind = 'website' | 'system';
export type ThemeFilters = { page: number; query: string; kind: 'all' | ThemeKind; category: string };
export type ThemeSearchParams = Record<string, string | string[] | undefined>;
export type ThemeScreenshot = {
  url: string;
  alt: string;
  caption: string;
  width?: number;
  height?: number;
  retained: boolean;
  view?: 'standalone' | 'eidova';
  mode?: 'light' | 'dark';
  sourceRevision?: string;
  bytes?: number;
  sha256?: string;
  viewport?: { width: number; height: number; deviceScaleFactor: number };
};

export type ThemeSourceFile = { path: string; bytes: number; sha256: string; href: string };
export type ThemeSourceLink = { path: string; href: string };
export type ThemeDesignGuide = { href: string; path: string; sections: { heading?: string; paragraphs: string[] }[] };

export type ThemeRecord = {
  id: string;
  title: string;
  description: string;
  kind: ThemeKind;
  category: string;
  resourceKind: string;
  sourceUri: string;
  sourceHref: string;
  previewHref?: string;
  downloadHref?: string;
  fileCount?: number;
  entrypoint: string;
  concept?: { name: string; audience: string; purpose: string; primaryAction: string };
  sourceFiles?: ThemeSourceFile[];
  manifestHref?: string;
  setupHref?: string;
  designGuideHref?: string;
  siteTheme?: SiteTheme;
  design: {
    summary: string;
    composition: string[];
    typography: string[];
    palette: { name: string; value: string }[];
    materials: string[];
    useCases: string[];
    adaptation: string[];
    guide?: ThemeDesignGuide;
  };
  provenance: {
    author?: string; license: string; note: string; references: { label: string; href: string }[];
    authored?: ThemeSourceLink[];
    notices?: ThemeSourceLink[];
    upstream?: { source: string; url?: string; license: string; note?: string; files: ThemeSourceLink[]; notices: ThemeSourceLink[] }[];
    assets?: { path: string; href: string; author: string; license: string; source?: string; notice?: ThemeSourceLink }[];
  };
  implementation: {
    status: 'pending' | 'implemented' | 'verified';
    revision?: string;
    adapterAvailable: boolean;
    rendered: boolean;
    screenshots: ThemeScreenshot[];
    reviews?: { standalone: 'unreviewed' | 'passed'; eidova: 'unreviewed' | 'passed'; humanApproved: false };
  };
};

export type ThemeCatalogPage = {
  items: ThemeRecord[];
  filters: ThemeFilters;
  total: number;
  totalCatalog: number;
  pageCount: number;
  first: number;
  last: number;
  categories: string[];
  counts: Record<ThemeKind, number>;
};

const firstValue = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;

export function parseThemeFilters(params: ThemeSearchParams = {}): ThemeFilters {
  const value = firstValue(params.page) ?? '1';
  const page = /^\d{1,5}$/.test(value) ? Math.max(1, Number(value)) : 1;
  const kind = firstValue(params.kind);
  return {
    page,
    query: (firstValue(params.q) ?? '').trim().slice(0, 200),
    kind: kind === 'website' || kind === 'system' ? kind : 'all',
    category: (firstValue(params.category) ?? '').trim().slice(0, 120),
  };
}

export function themeListingHref(filters: Partial<ThemeFilters> = {}) {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.kind && filters.kind !== 'all') params.set('kind', filters.kind);
  if (filters.category) params.set('category', filters.category);
  if (filters.page && filters.page > 1) params.set('page', String(filters.page));
  return '/themes' + (params.size ? '?' + params.toString() : '');
}

export function themeDetailHref(id: string) {
  return '/themes/' + encodeURIComponent(id);
}

export function paginateThemes(records: readonly ThemeRecord[], input: Partial<ThemeFilters> = {}): ThemeCatalogPage {
  const categories = [...new Set(records.map(theme => theme.category))].sort((a, b) => a.localeCompare(b));
  const { page = 1 } = input;
  const filters: ThemeFilters = {
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    query: (input.query ?? '').trim().slice(0, 200),
    kind: input.kind === 'website' || input.kind === 'system' ? input.kind : 'all',
    category: categories.includes(input.category ?? '') ? input.category! : '',
  };
  const terms = filters.query.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const matches = records.filter(theme => {
    if (filters.query && terms.length === 0) return false;
    if (filters.kind !== 'all' && theme.kind !== filters.kind) return false;
    if (filters.category && theme.category !== filters.category) return false;
    if (!terms.length) return true;
    const text = [theme.id, theme.title, theme.description, theme.category, theme.concept?.name, theme.concept?.audience, theme.concept?.purpose, theme.concept?.primaryAction, ...theme.design.useCases].join(' ').toLocaleLowerCase();
    return terms.every(term => text.includes(term));
  });
  const pageCount = Math.max(1, Math.ceil(matches.length / THEME_PAGE_SIZE));
  filters.page = Math.min(filters.page, pageCount);
  const offset = (filters.page - 1) * THEME_PAGE_SIZE;
  const items = matches.slice(offset, offset + THEME_PAGE_SIZE);
  return {
    items,
    filters,
    total: matches.length,
    totalCatalog: records.length,
    pageCount,
    first: items.length ? offset + 1 : 0,
    last: offset + items.length,
    categories,
    counts: {
      website: records.filter(theme => theme.kind === 'website').length,
      system: records.filter(theme => theme.kind === 'system').length,
    },
  };
}
