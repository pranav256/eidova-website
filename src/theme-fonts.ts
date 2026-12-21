import interLicense from '@fontsource/inter/LICENSE?raw';
import geistLicense from '@fontsource/geist/LICENSE?raw';
import newsreaderLicense from '@fontsource-variable/newsreader/LICENSE?raw';
import spaceGroteskLicense from '@fontsource/space-grotesk/LICENSE?raw';
import jetbrainsMonoLicense from '@fontsource-variable/jetbrains-mono/LICENSE?raw';
import spaceMonoLicense from '@fontsource/space-mono/LICENSE?raw';
import dotoLicense from '@fontsource/doto/LICENSE?raw';

type FontSource = { family: string; pattern: RegExp; faces: [string, 'normal' | 'italic', URL][]; license: string };
const fontSources: FontSource[] = [
  { family: 'Inter', pattern: /\binter\b/i, faces: [['400', 'normal', new URL('../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2?no-inline', import.meta.url)], ['500', 'normal', new URL('../node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2?no-inline', import.meta.url)], ['600', 'normal', new URL('../node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2?no-inline', import.meta.url)]], license: interLicense },
  { family: 'Geist', pattern: /geist/i, faces: [['400', 'normal', new URL('../node_modules/@fontsource/geist/files/geist-latin-400-normal.woff2?no-inline', import.meta.url)], ['500', 'normal', new URL('../node_modules/@fontsource/geist/files/geist-latin-500-normal.woff2?no-inline', import.meta.url)]], license: geistLicense },
  { family: 'Newsreader Variable', pattern: /newsreader/i, faces: [['200 800', 'normal', new URL('../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2?no-inline', import.meta.url)], ['200 800', 'italic', new URL('../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-italic.woff2?no-inline', import.meta.url)]], license: newsreaderLicense },
  { family: 'JetBrains Mono Variable', pattern: /jetbrains\s*mono/i, faces: [['100 800', 'normal', new URL('../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?no-inline', import.meta.url)]], license: jetbrainsMonoLicense },
  { family: 'Space Grotesk', pattern: /space\s*grotesk/i, faces: [['400', 'normal', new URL('../node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-400-normal.woff2?no-inline', import.meta.url)], ['500', 'normal', new URL('../node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.woff2?no-inline', import.meta.url)]], license: spaceGroteskLicense },
  { family: 'Space Mono', pattern: /space\s*mono/i, faces: [['400', 'normal', new URL('../node_modules/@fontsource/space-mono/files/space-mono-latin-400-normal.woff2?no-inline', import.meta.url)], ['700', 'normal', new URL('../node_modules/@fontsource/space-mono/files/space-mono-latin-700-normal.woff2?no-inline', import.meta.url)]], license: spaceMonoLicense },
  { family: 'Doto', pattern: /\bdoto\b/i, faces: [['400', 'normal', new URL('../node_modules/@fontsource/doto/files/doto-latin-400-normal.woff2?no-inline', import.meta.url)], ['500', 'normal', new URL('../node_modules/@fontsource/doto/files/doto-latin-500-normal.woff2?no-inline', import.meta.url)], ['600', 'normal', new URL('../node_modules/@fontsource/doto/files/doto-latin-600-normal.woff2?no-inline', import.meta.url)]], license: dotoLicense },
];

const fontCache = new Map<string, Promise<string>>();
export type ThemeFonts = { key: string; css: string };

async function dataUrl(source: URL): Promise<string> {
  let loading = fontCache.get(source.href);
  if (!loading) {
    loading = fetch(source).then(async response => {
      if (!response.ok) throw new Error('Theme font failed to load.');
      const bytes = new Uint8Array(await response.arrayBuffer());
      let binary = '';
      for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
      return `data:font/woff2;base64,${btoa(binary)}`;
    }).catch(error => {
      fontCache.delete(source.href);
      throw error;
    });
    fontCache.set(source.href, loading);
  }
  return loading;
}

export async function loadThemeFonts(tokens: Record<string, string>): Promise<ThemeFonts> {
  const stacks = ['--font-sans', '--font-display', '--font-mono'].map(property => tokens[property] ?? '').join(' ');
  const fonts = fontSources.filter(font => font.pattern.test(stacks));
  const css = (await Promise.all(fonts.map(async font => {
    const faces = await Promise.all(font.faces.map(async ([weight, style, source]) => `@font-face{font-family:'${font.family}';font-style:${style};font-weight:${weight};font-display:swap;src:url('${await dataUrl(source)}') format('woff2')}`));
    return `/* ${font.family}: bundled font license\n${font.license}\n*/\n${faces.join('\n')}`;
  }))).join('\n');
  return { key: [...new Set(fonts.map(font => font.family))].sort().join('|'), css };
}
