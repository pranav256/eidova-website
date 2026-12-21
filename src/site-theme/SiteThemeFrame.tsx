'use client';

import type { SiteThemeSlots } from './types';
import { useSiteTheme } from './SiteThemeProvider';

export function SiteThemeFrame({ slots, page = 'content', className = '' }: {
  slots: SiteThemeSlots;
  page?: 'home' | 'catalog' | 'detail' | 'themes' | 'theme-detail' | 'docs' | 'setup' | 'resources' | 'playground' | 'content';
  className?: string;
}) {
  const { theme, appearance, readiness } = useSiteTheme();
  return <div className={`site-theme-frame ${className}`} data-site-theme={theme.id} data-theme-revision={theme.revision} data-theme-readiness={readiness} data-layout={theme.layout} data-theme-family={theme.layout} data-appearance={appearance} data-page={page}>
    <a className="site-theme-skip" href="#main-content">Skip to content</a>
    <div className="site-theme-header" data-theme-slot="header">{slots.header}</div>
    <main id="main-content" className="site-theme-main" tabIndex={-1}>
      {slots.hero != null && <div className="site-theme-hero" data-theme-slot="hero">{slots.hero}</div>}
      <div className="site-theme-primary" data-theme-slot="primary">{slots.primary}</div>
      {slots.secondary != null && <div className="site-theme-secondary" data-theme-slot="secondary">{slots.secondary}</div>}
    </main>
    <div className="site-theme-footer" data-theme-slot="footer">{slots.footer}</div>
  </div>;
}
