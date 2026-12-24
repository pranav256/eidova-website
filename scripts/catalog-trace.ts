import { readFileSync } from 'node:fs';
import { attachDesignGuide, MAX_INLINE_DESIGN_GUIDE_BYTES, projectThemeDetail } from '../src/catalog/details';
import { mergeGeneratedThemes } from '../src/catalog/generated';
import { getRetainedThemes } from '../src/catalog/retained';

export function catalogTraceFiles(): string[] {
  let index: string;
  try {
    index = readFileSync('public/theme-assets/index.json', 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }

  const paths = new Set<string>();
  for (const theme of mergeGeneratedThemes(getRetainedThemes(), JSON.parse(index))) {
    if (!theme.implementation.revision) continue;
    const manifest = `public${theme.manifestHref}`;
    const detail = projectThemeDetail(theme, JSON.parse(readFileSync(manifest, 'utf8')));
    paths.add('manifest.json');
    const guide = detail.sourceFiles?.find(file => file.href === detail.designGuideHref);
    if (guide && guide.bytes <= MAX_INLINE_DESIGN_GUIDE_BYTES) {
      const path = `public${guide.href}`;
      attachDesignGuide(detail, readFileSync(path));
      paths.add(`source/${guide.path}`);
    }
  }
  // The compiler combines includes into one regex. Keep its size independent of the theme count.
  return Array.from(paths, path => `public/theme-assets/*/*/${path.replace(/[()[\]{}*?!+@|]/g, '\\$&')}`);
}
