import brand from '../brand.json';
import type { Metadata, Viewport } from 'next';
import type { CSSProperties, ReactNode } from 'react';
import { siteOrigin } from '../migration/metadata';
import { ThemeBootstrapScript } from '../site-theme/ThemeBootstrapScript';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: `${brand.name} — Build websites worth looking at`, template: `%s · ${brand.name}` },
  description: 'A design system for coding agents. Explore working components, original website directions and complete source. Build and review in your own project.',
  applicationName: brand.name,
  icons: { icon: brand.logo },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, colorScheme: 'light dark' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" style={{ '--brand-logo': `url("${brand.logo}")` } as CSSProperties} suppressHydrationWarning><head><ThemeBootstrapScript /></head><body>{children}</body></html>;
}
