import brand from '../brand.json';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Page not found',
  description: `This ${brand.name} page could not be found. Browse themes, resources or documentation.`,
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return <main className="migration-error"><p className="site-eyebrow">404 / {brand.name}</p><h1>This page is not here.</h1><p>Find a theme, open the resource library or return to the manual.</p><nav className="migration-actions" aria-label="Find a page"><a className="migration-link migration-link-primary" href="/themes">Browse themes</a><a className="migration-link" href="/resources">Resources</a><a className="migration-link" href="/docs">Docs</a></nav></main>;
}
