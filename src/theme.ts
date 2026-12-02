import { useEffect, useState } from 'react';
import { defaultDesignSystemId, designSystems, resolveDesignSystemId, type ThemeMode } from './design-catalog';

export type { ThemeMode } from './design-catalog';
export const catalogThemes = designSystems;
const paletteOwners = new Map<string, string>();
export const pageThemeOwners = Object.fromEntries(Object.entries(catalogThemes).map(([id, theme]) => {
  const key = JSON.stringify(theme.modes);
  if (!paletteOwners.has(key)) paletteOwners.set(key, id);
  return [id, paletteOwners.get(key)!];
}));
const modeKey = 'eidova-theme';
const pageThemeKey = 'eidova-page-theme';
const appearanceEvent = 'eidova-appearance-change';
const sitePage = !new URLSearchParams(window.location.search).has('specimen');
const paletteProperties = [...new Set(Object.values(catalogThemes).flatMap(item => Object.values(item.modes).flatMap(palette => Object.keys({ ...palette.tokens, ...palette.siteOverrides }))))];

export function readPageTheme(): string | null {
  if (!sitePage) return null;
  let id = new URLSearchParams(window.location.search).get('page-theme');
  if (id === null) {
    try { id = localStorage.getItem(pageThemeKey); }
    catch { /* Shared links still work without storage. */ }
  }
  return resolveDesignSystemId(id);
}

function readThemeChoice(): ThemeMode | null {
  const mode = new URLSearchParams(window.location.search).get('mode');
  if (mode === 'dark' || mode === 'light') return mode;
  try {
    const saved = localStorage.getItem(modeKey);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch { /* URL appearance and system preferences work when storage is disabled. */ }
  return null;
}

export function readTheme(): ThemeMode {
  return readThemeChoice() ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}

export function appearanceHref(href: string): string {
  if (href.startsWith('#')) return href;
  const url = new URL(href, window.location.href);
  if (url.origin !== window.location.origin) return href;
  if (!url.searchParams.has('page-theme')) url.searchParams.set('page-theme', readPageTheme() ?? 'eidova-default');
  const mode = readThemeChoice();
  if (!url.searchParams.has('mode') && mode) url.searchParams.set('mode', mode);
  return url.pathname + url.search + url.hash;
}

export function applyTheme(mode: ThemeMode, save = false): void {
  const root = document.documentElement;
  root.dataset.theme = mode;
  for (const property of paletteProperties) root.style.removeProperty(property);
  const id = readPageTheme();
  const effectiveId = id ?? defaultDesignSystemId;
  const palette = catalogThemes[effectiveId].modes[mode];
  for (const [property, value] of Object.entries({ ...palette.tokens, ...palette.siteOverrides })) {
    root.style.setProperty(property, value);
  }
  root.dataset.designSystem = effectiveId;
  root.dataset.brand = id ? 'eidova-catalog' : 'eidova-mistral-ai';
  if (id) root.dataset.pageTheme = id;
  else delete root.dataset.pageTheme;
  root.style.colorScheme = mode;
  const background = getComputedStyle(root).getPropertyValue('--background').trim();
  if (background) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
  if (save) {
    try { localStorage.setItem(modeKey, mode); }
    catch { /* Appearance and URL state work when storage is unavailable. */ }
  }
}

export function useAppearance() {
  const [theme, setTheme] = useState(readTheme);
  const [pageTheme, setPageTheme] = useState(readPageTheme);
  useEffect(() => {
    const restore = () => {
      const mode = readTheme();
      applyTheme(mode);
      setTheme(mode);
      setPageTheme(readPageTheme());
    };
    window.addEventListener('popstate', restore);
    window.addEventListener(appearanceEvent, restore);
    const preference = window.matchMedia('(prefers-color-scheme: dark)');
    preference.addEventListener('change', restore);
    const syncStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === modeKey || event.key === pageThemeKey) restore();
    };
    window.addEventListener('storage', syncStorage);
    return () => {
      window.removeEventListener('popstate', restore);
      window.removeEventListener(appearanceEvent, restore);
      preference.removeEventListener('change', restore);
      window.removeEventListener('storage', syncStorage);
    };
  }, []);
  function toggleTheme() {
    const mode = theme === 'dark' ? 'light' : 'dark';
    applyTheme(mode, true);
    const url = new URL(window.location.href);
    url.searchParams.set('mode', mode);
    window.history.replaceState(null, '', url);
    setTheme(mode);
    window.dispatchEvent(new Event(appearanceEvent));
  }
  function selectPageTheme(id: string | null) {
    if (!sitePage || (id !== null && !Object.hasOwn(catalogThemes, id))) return;
    if (id === readPageTheme()) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has('page-theme')) {
      url.searchParams.set('page-theme', readPageTheme() ?? 'eidova-default');
      window.history.replaceState(null, '', url);
    }
    // An explicit default survives shared links and Back even with a saved theme.
    url.searchParams.set('page-theme', id ?? 'eidova-default');
    window.history.pushState(null, '', url);
    try { if (id) localStorage.setItem(pageThemeKey, id); else localStorage.removeItem(pageThemeKey); }
    catch { /* The current page and its URL still retain the selection. */ }
    applyTheme(readTheme());
    setPageTheme(id);
    window.dispatchEvent(new Event(appearanceEvent));
  }
  return { theme, toggleTheme, pageTheme, selectPageTheme };
}
