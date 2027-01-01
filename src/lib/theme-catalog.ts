import 'server-only';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { paginateThemes, type ThemeFilters, type ThemeRecord, type ThemeScreenshot } from '../catalog/model';
import { getRetainedThemes } from '../catalog/retained';
import { mergeGeneratedThemes } from '../catalog/generated';
import { attachDesignGuide, MAX_INLINE_DESIGN_GUIDE_BYTES, projectThemeDetail } from '../catalog/details';

export { parseThemeFilters, themeDetailHref, themeListingHref, THEME_PAGE_SIZE } from '../catalog/model';
export type { ThemeCatalogPage, ThemeFilters, ThemeRecord, ThemeSearchParams } from '../catalog/model';

const retained = getRetainedThemes();
const indexPath = join(process.cwd(), 'public', 'theme-assets', 'index.json');
let catalogCache = { signature: '', records: retained, byId: new Map(retained.map(theme => [theme.id, theme])) };

function currentCatalog() {
  let signature = '';
  try {
    const stat = statSync(indexPath);
    signature = `${stat.mtimeMs}:${stat.size}`;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  if (signature !== catalogCache.signature) {
    const records = signature ? mergeGeneratedThemes(retained, JSON.parse(readFileSync(indexPath, 'utf8')), 'runtime') : retained;
    catalogCache = { signature, records, byId: new Map(records.map(theme => [theme.id, theme])) };
  }
  return catalogCache;
}

function retainedScreenshot(theme: ThemeRecord): ThemeScreenshot[] {
  if (!existsSync(join(process.cwd(), 'public', 'themes', theme.id + '.webp'))) return [];
  return [{
    url: '/themes/' + theme.id + '.webp',
    alt: `${theme.title} retained catalog example`,
    caption: 'Retained catalog capture. This image is not a capture or rendered review of the replacement website.',
    retained: true,
  }];
}

export function getThemeCatalog(filters: Partial<ThemeFilters> = {}) {
  const page = paginateThemes(currentCatalog().records, filters);
  return { ...page, items: page.items.map(theme => {
    const { revision, screenshots } = theme.implementation;
    if (!revision) return withScreenshots(theme);
    const coverHref = '/theme-covers/' + revision + '.webp';
    return !screenshots.length && existsSync(join(process.cwd(), 'public', coverHref)) ? { ...theme, coverHref } : theme;
  }) };
}

export function getThemeSummary(id: string): ThemeRecord | undefined {
  const theme = currentCatalog().byId.get(id);
  return theme && withScreenshots(theme);
}

export function getTheme(id: string): ThemeRecord | undefined {
  const theme = getThemeSummary(id);
  if (!theme?.implementation.revision) return theme;
  // next.config.ts traces the exact revision files behind these validated public URLs.
  const manifest = readFileSync(/* turbopackIgnore: true */ `${process.cwd()}/public${theme.manifestHref}`, 'utf8');
  const detail = projectThemeDetail(theme, JSON.parse(manifest));
  const guide = detail.sourceFiles?.find(file => file.href === detail.designGuideHref);
  return guide && guide.bytes <= MAX_INLINE_DESIGN_GUIDE_BYTES
    ? attachDesignGuide(detail, readFileSync(/* turbopackIgnore: true */ `${process.cwd()}/public${guide.href}`))
    : detail;
}

export function themeMetadataTitle(theme: ThemeRecord): string {
  const title = `${theme.title} website theme`;
  const shared = currentCatalog().records.some(other => other.id !== theme.id && other.title === theme.title);
  return shared && theme.concept ? `${title} — ${theme.concept.name}` : title;
}

export function getThemeIds() {
  return currentCatalog().records.map(theme => theme.id);
}

function withScreenshots(theme: ThemeRecord): ThemeRecord {
  if (theme.implementation.status !== 'pending') return theme;
  return { ...theme, implementation: { ...theme.implementation, screenshots: retainedScreenshot(theme) } };
}
