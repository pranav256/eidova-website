'use client';

import type { SiteThemeSlots } from './types';
import type { ReactNode } from 'react';
import { useSiteTheme } from './SiteThemeProvider';
import './ferrari.css';

export function SiteThemeFrame({ slots, page = 'content', className = '', ferrariHome }: {
  slots: SiteThemeSlots;
  page?: 'home' | 'components' | 'foundations' | 'catalog' | 'detail' | 'themes' | 'theme-detail' | 'docs' | 'setup' | 'resources' | 'playground' | 'content';
  className?: string;
  ferrariHome?: ReactNode;
}) {
  const { theme, appearance, motion, readiness } = useSiteTheme();
  return <div className={`site-theme-frame ${className}`} data-site-theme={theme.id} data-presentation={theme.id === 'ferrari' ? 'ferrari-01' : undefined} data-theme-revision={theme.revision} data-theme-readiness={readiness} data-layout={theme.layout} data-theme-family={theme.layout} data-appearance={appearance} data-motion={motion} data-page={page}>
    <a className="site-theme-skip" href="#main-content">Skip to content</a>
    <div className="site-theme-header" data-theme-slot="header">{slots.header}</div>
    <main id="main-content" className="site-theme-main" tabIndex={-1}>
      {theme.id === 'ferrari' && ferrariHome ? ferrariHome : <>
      {slots.hero != null && <div className="site-theme-hero" data-theme-slot="hero">{slots.hero}</div>}
      <div className="site-theme-primary" data-theme-slot="primary">{slots.primary}</div>
      {slots.secondary != null && <div className="site-theme-secondary" data-theme-slot="secondary">{slots.secondary}</div>}
      </>}
    </main>
    <div className="site-theme-footer" data-theme-slot="footer">{slots.footer}</div>
  </div>;
}
