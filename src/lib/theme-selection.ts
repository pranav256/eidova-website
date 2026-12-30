export type ThemeAppearance = 'system' | 'light' | 'dark';
export type ThemeNavigationParams = Record<string, string | string[] | undefined>;

export type SavedThemeSelection = {
  version: 1;
  themeId: string | null;
  appearance: ThemeAppearance;
};

export type ThemeSelection = SavedThemeSelection & {
  explicitTheme: boolean;
  explicitAppearance: boolean;
  invalidTheme: boolean;
};

export const themeSelectionKey = 'eidova-site-appearance-v1';
export const defaultThemeId = 'eidova-default';
export const defaultAppearance: ThemeAppearance = 'dark';
const internalOrigin = 'https://eidova.invalid';

export function isThemeId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,80}$/.test(value);
}

export function isThemeAppearance(value: unknown): value is ThemeAppearance {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function parseSavedThemeSelection(value: string | null): SavedThemeSelection | null {
  if (!value || value.length > 512) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object') return null;
    const record = parsed as Record<string, unknown>;
    if (record.version !== 1 || !isThemeAppearance(record.appearance)) return null;
    if (record.themeId !== null && !isThemeId(record.themeId)) return null;
    return {
      version: 1,
      themeId: record.themeId === defaultThemeId ? null : record.themeId,
      appearance: record.appearance,
    };
  } catch {
    // Malformed saved preferences have the same fallback as a missing selection.
    return null;
  }
}

export function readSavedThemeSelection(storage: Pick<Storage, 'getItem'>): SavedThemeSelection | null {
  try {
    return parseSavedThemeSelection(storage.getItem(themeSelectionKey));
  } catch {
    // Browsers can deny storage access. URL and system preferences still apply.
    return null;
  }
}

export function saveThemeSelection(storage: Pick<Storage, 'setItem'>, selection: SavedThemeSelection): boolean {
  try {
    storage.setItem(themeSelectionKey, JSON.stringify({ version: 1, themeId: selection.themeId, appearance: selection.appearance }));
    return true;
  } catch {
    // The caller keeps the selection in the URL when persistence fails.
    return false;
  }
}

export function parseThemeSelection(params: URLSearchParams, saved: SavedThemeSelection | null = null): ThemeSelection {
  const explicitTheme = params.has('theme');
  const requestedTheme = params.get('theme');
  const validTheme = isThemeId(requestedTheme);
  const requestedAppearance = params.get('mode');
  const explicitAppearance = params.has('mode');
  return {
    version: 1,
    themeId: explicitTheme ? validTheme && requestedTheme !== defaultThemeId ? requestedTheme : null : saved?.themeId ?? null,
    appearance: explicitAppearance ? isThemeAppearance(requestedAppearance) ? requestedAppearance : 'system' : saved?.appearance ?? defaultAppearance,
    explicitTheme,
    explicitAppearance,
    invalidTheme: explicitTheme && !validTheme,
  };
}

export function themeSelectionHref(href: string, selection: Pick<SavedThemeSelection, 'themeId' | 'appearance'>, base = internalOrigin): string {
  const url = new URL(href, base);
  if (url.origin !== new URL(base).origin || !['http:', 'https:'].includes(url.protocol)) return href;
  url.searchParams.delete('page-theme');
  url.searchParams.set('theme', selection.themeId ?? defaultThemeId);
  url.searchParams.set('mode', selection.appearance);
  return url.pathname + url.search + url.hash;
}

export function themeNavigationHref(href: string, params: ThemeNavigationParams = {}): string {
  if (href.startsWith('#')) return href;
  const url = new URL(href, internalOrigin);
  const productPage = ['/', '/themes', '/components', '/foundations', '/docs', '/setup', '/resources', '/playground'].includes(url.pathname) || /^\/themes\/[^/]+(?:\/source)?$/.test(url.pathname);
  if (url.origin !== internalOrigin || !productPage) return href;
  for (const key of ['theme', 'mode']) {
    const value = Array.isArray(params[key]) ? params[key][0] : params[key];
    if (value !== undefined && !url.searchParams.has(key)) url.searchParams.set(key, value);
  }
  return url.pathname + url.search + url.hash;
}

export function shareThemeHref(href: string, selection: Pick<SavedThemeSelection, 'themeId' | 'appearance'>): string {
  const url = new URL(href);
  return new URL(themeSelectionHref(href, selection, url.origin), url.origin).href;
}

export function canonicalContentHref(href: string, base = internalOrigin): string {
  const url = new URL(href, base);
  for (const name of ['theme', 'page-theme', 'mode']) url.searchParams.delete(name);
  url.hash = '';
  return url.pathname + url.search;
}
