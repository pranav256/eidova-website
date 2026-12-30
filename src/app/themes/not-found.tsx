import brand from '../../brand.json';
import { PageFrame } from '../../migration/PageFrame';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Theme not found',
  description: `This theme is not in the current ${brand.name} catalog. Browse the available themes.`,
  robots: { index: false, follow: true },
};

export default function ThemeNotFound() {
  return <PageFrame page="themes" hero={<><h1>Theme not found</h1><p>This identity is not in the current catalog. Browse the complete collection to find an available theme.</p></>}
    primary={<a className="text-link" href="/themes">Browse all themes</a>}
  />;
}
