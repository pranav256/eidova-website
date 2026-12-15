import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ThemeDesign, ThemeIntro, ThemeUsage } from '../../../catalog/CatalogContent';
import { getTheme, getThemeIds, themeDetailHref, themeMetadataTitle, type ThemeSearchParams } from '../../../lib/theme-catalog';
import { PageFrame } from '../../../migration/PageFrame';
import { contentMetadata } from '../../../migration/metadata';
import { ApplyThemeButton } from '../../../site-theme';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<ThemeSearchParams> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getThemeIds().map(id => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const theme = getTheme((await params).id);
  if (!theme) notFound();
  const title = themeMetadataTitle(theme);
  const metadata = contentMetadata(title, theme.description, themeDetailHref(theme.id));
  const screenshot = theme.implementation.screenshots.find(shot => shot.view === 'standalone') ?? theme.implementation.screenshots[0];
  return screenshot ? {
    ...metadata,
    openGraph: { ...metadata.openGraph, images: [{ url: screenshot.url, alt: screenshot.alt }] },
    twitter: { card: 'summary_large_image', title, description: theme.description, images: [{ url: screenshot.url, alt: screenshot.alt }] },
  } : metadata;
}

export default async function ThemeDetailPage({ params, searchParams }: Props) {
  const theme = getTheme((await params).id);
  if (!theme) notFound();
  const search = await searchParams;
  const applyAction = theme.siteTheme ? <ApplyThemeButton theme={theme.siteTheme} /> : undefined;
  return <PageFrame page="theme-detail" searchParams={search}
    hero={<><ThemeIntro theme={theme} searchParams={search} />{applyAction && <div className="theme-detail-quick-actions">{applyAction}</div>}</>}
    primary={<ThemeDesign theme={theme} searchParams={search} />}
    secondary={<ThemeUsage theme={theme} searchParams={search} applyAction={applyAction ? null : undefined} />}
  />;
}
