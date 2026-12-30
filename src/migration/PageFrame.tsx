import brand from '../brand.json';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ReactNode } from 'react';
import { defaultAppearance, defaultThemeId, isThemeAppearance, isThemeId } from '../lib/theme-selection';
import { SiteThemeFrame, SiteThemeProvider, ThemeControls, defaultSiteTheme, parseSiteTheme, type SiteTheme } from '../site-theme';
import { firstParam, mcpRepository, websiteRepository, type SearchParams } from './metadata';
import { NavigationPersistence } from './NavigationPersistence.client';
import { ThemeNavigationLink } from '../site-theme/ThemeNavigation';

type PageFrameProps = {
  page: 'home' | 'components' | 'foundations' | 'docs' | 'resources' | 'playground' | 'setup' | 'themes' | 'theme-detail';
  searchParams?: SearchParams;
  hero?: ReactNode;
  primary?: ReactNode;
  secondary?: ReactNode;
  children?: ReactNode;
  ferrariHome?: ReactNode;
};

const navigation = [['/foundations', 'Foundations', 'foundations'], ['/components', 'Components', 'components'], ['/themes', 'Themes', 'themes'], ['/playground', 'Playground', 'playground'], ['/docs', 'Docs', 'docs']] as const;

async function initialTheme(params: SearchParams): Promise<SiteTheme> {
  const id = firstParam(params.theme);
  if (id === defaultThemeId || !isThemeId(id)) return defaultSiteTheme;
  try {
    const manifest: unknown = JSON.parse(await readFile(join(process.cwd(), 'public', 'theme-assets', id, 'manifest.json'), 'utf8'));
    if (!manifest || typeof manifest !== 'object') return defaultSiteTheme;
    const entry = manifest as { id?: string; revision?: string; siteTheme?: unknown };
    const selected = parseSiteTheme(entry.siteTheme);
    return selected?.id === id && selected.revision === entry.revision ? selected : defaultSiteTheme;
  } catch {
    // Unfinished or unreadable pointers use the server default; the provider reports requested-theme failures.
    return defaultSiteTheme;
  }
}

function Header({ page, searchParams }: { page: PageFrameProps['page']; searchParams: SearchParams }) {
  const destinations = navigation.map(([href, label, key]) => <ThemeNavigationLink searchParams={searchParams} key={href} href={href} aria-current={page === key || (page === 'theme-detail' && key === 'themes') ? 'page' : undefined}>{label}</ThemeNavigationLink>);
  return <header className="site-header"><div className="header-inner">
    <ThemeNavigationLink searchParams={searchParams} className="wordmark" href="/" aria-label={`${brand.name} home`}><span className="brand-emblem" aria-hidden="true" /><span className="brand-name">{brand.name}</span></ThemeNavigationLink>
    <nav className="desktop-navigation" aria-label="Main navigation">{destinations}</nav>
    <div className="header-actions"><ThemeNavigationLink searchParams={searchParams} className="connect-link" href="/setup">Connect agent <span aria-hidden="true">↗</span></ThemeNavigationLink></div>
    <details className="mobile-menu" name="site-menu"><summary>Menu</summary><nav aria-label="Mobile navigation">{destinations}<ThemeNavigationLink searchParams={searchParams} href="/setup">Connect agent</ThemeNavigationLink></nav></details>
  </div></header>;
}

function Footer({ searchParams }: { searchParams: SearchParams }) {
  return <footer className="site-footer"><div className="footer-top">
    <div className="footer-statement"><ThemeNavigationLink href="/" searchParams={searchParams} className="wordmark"><span className="brand-emblem" aria-hidden="true" />{brand.name}</ThemeNavigationLink><p>A design system for people with ideas. And the agents that help build them.</p></div>
    <nav aria-label="Explore"><h2>Explore</h2><ul>{navigation.map(([href, label]) => <li key={href}><ThemeNavigationLink searchParams={searchParams} href={href}>{label}</ThemeNavigationLink></li>)}</ul></nav>
    <nav aria-label="For agents"><h2>For agents</h2><ul><li><ThemeNavigationLink searchParams={searchParams} href="/setup">Connect a client</ThemeNavigationLink></li><li><a href="/AGENTS.md">AGENTS.md starter</a></li><li><a href="/llms.txt">llms.txt</a></li></ul></nav>
    <nav aria-label="Source"><h2>Source</h2><ul><li><ThemeNavigationLink searchParams={searchParams} href="/resources">Resources</ThemeNavigationLink></li><li><a href={websiteRepository}>Website code ↗</a></li><li><a href={mcpRepository}>Server code ↗</a></li></ul></nav>
  </div><p className="footer-meta">Built by <a href="https://pranav256.vercel.app">Pranav PK</a><a href={websiteRepository + '/blob/main/LICENSE'}>License ↗</a><a href="/licenses/hero-patterns-NOTICE.txt">Retained asset notices</a></p></footer>;
}

export async function PageFrame({ page, searchParams = {}, hero, primary, secondary, children, ferrariHome }: PageFrameProps) {
  const selected = await initialTheme(searchParams);
  const mode = firstParam(searchParams.mode);
  const initialAppearance = isThemeAppearance(mode) ? mode : searchParams.mode === undefined ? defaultAppearance : 'system';
  return <SiteThemeProvider initialTheme={selected} initialAppearance={initialAppearance}>
    <NavigationPersistence />
    <SiteThemeFrame ferrariHome={ferrariHome} page={page === 'themes' ? 'catalog' : page === 'theme-detail' ? 'detail' : page} className={page === 'home' ? 'lustre-home' : page === 'docs' ? 'docs-main' : ''} slots={{
      header: <><Header page={page} searchParams={searchParams} /><ThemeControls /></>,
      hero,
      primary: primary ?? children,
      secondary,
      footer: <Footer searchParams={searchParams} />,
    }} />
  </SiteThemeProvider>;
}
