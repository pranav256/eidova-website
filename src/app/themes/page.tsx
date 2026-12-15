import type { Metadata } from 'next';
import { CatalogIntro, CatalogResults } from '../../catalog/CatalogContent';
import { getThemeCatalog, parseThemeFilters, themeListingHref, type ThemeSearchParams } from '../../lib/theme-catalog';
import { PageFrame } from '../../migration/PageFrame';
import { contentMetadata } from '../../migration/metadata';

type Props = { searchParams: Promise<ThemeSearchParams> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const catalog = getThemeCatalog(parseThemeFilters(await searchParams));
  const canonical = themeListingHref(catalog.filters);
  const page = catalog.filters.page > 1 ? ` — page ${catalog.filters.page}` : '';
  return {
    ...contentMetadata(`Website themes${page}`, `Explore ${catalog.total} theme identities with design notes, source information and available website previews.`, canonical),
    robots: { index: !catalog.filters.query, follow: true },
  };
}

export default async function ThemesPage({ searchParams }: Props) {
  const params = await searchParams;
  const catalog = getThemeCatalog(parseThemeFilters(params));
  return <PageFrame page="themes" searchParams={params}
    hero={<CatalogIntro count={catalog.totalCatalog} />}
    primary={<CatalogResults catalog={catalog} searchParams={params} />}
  />;
}
