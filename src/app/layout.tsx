import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import { siteOrigin } from '../migration/metadata';
import { ThemeBootstrapScript } from '../site-theme/ThemeBootstrapScript';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: 'Eidova — Build websites worth looking at', template: '%s · Eidova' },
  description: 'Website blueprints, reference research, themes and review tools for your coding agent. One MCP connection.',
  applicationName: 'Eidova',
  icons: { icon: '/logo.svg' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, colorScheme: 'light dark' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><ThemeBootstrapScript /></head><body>{children}<Analytics /></body></html>;
}
