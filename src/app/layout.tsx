import brand from '../brand.json';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { siteOrigin } from '../migration/metadata';
import { ThemeBootstrapScript } from '../site-theme/ThemeBootstrapScript';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: `${brand.name} · Build websites worth looking at`, template: `%s · ${brand.name}` },
  description: 'Website blueprints, reference research, themes and review tools for your coding agent. One MCP connection.',
  applicationName: brand.name,
  icons: { icon: '/brand/artulo-icon-32.png', apple: '/brand/artulo-icon-180.png' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, colorScheme: 'light dark' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><ThemeBootstrapScript /></head><body>{children}</body></html>;
}
