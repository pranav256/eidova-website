import interLicense from '@fontsource/inter/LICENSE?raw';
import geistLicense from '@fontsource/geist/LICENSE?raw';
import newsreaderLicense from '@fontsource-variable/newsreader/LICENSE?raw';
import spaceGroteskLicense from '@fontsource/space-grotesk/LICENSE?raw';
import jetbrainsMonoLicense from '@fontsource-variable/jetbrains-mono/LICENSE?raw';
import spaceMonoLicense from '@fontsource/space-mono/LICENSE?raw';
import dotoLicense from '@fontsource/doto/LICENSE?raw';

export const playgroundFonts = [
  { id: 'system', label: 'System', family: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
  { id: 'inter', label: 'Inter', family: "'Eidova Inter', ui-sans-serif, system-ui, sans-serif" },
  { id: 'geist', label: 'Geist', family: "'Eidova Geist', ui-sans-serif, system-ui, sans-serif" },
  { id: 'newsreader', label: 'Newsreader', family: "'Eidova Newsreader', Georgia, serif" },
  { id: 'space-grotesk', label: 'Space Grotesk', family: "'Eidova Space Grotesk', ui-sans-serif, system-ui, sans-serif" },
  { id: 'jetbrains-mono', label: 'JetBrains Mono', family: "'Eidova JetBrains Mono', ui-monospace, monospace" },
  { id: 'space-mono', label: 'Space Mono', family: "'Eidova Space Mono', ui-monospace, monospace" },
  { id: 'doto', label: 'Doto', family: "'Eidova Doto', ui-monospace, monospace" },
] as const;

export type PlaygroundFontId = typeof playgroundFonts[number]['id'];

export function isPlaygroundFontId(value: unknown): value is PlaygroundFontId {
  return playgroundFonts.some(font => font.id === value);
}

type EmbeddedFont = { family: string; faces: [string, string][]; license: string };
type WebFontId = Exclude<PlaygroundFontId, 'system'>;
type FontSource = { family: string; faces: [string, URL][]; license: string };
export type LoadedPlaygroundFonts = { key: string; css: string };

// URL metadata stays small; font bytes are fetched only for the selected families.
const fontSources: Record<WebFontId, FontSource> = {
  inter: {
    family: 'Eidova Inter',
    faces: [
      ['400', new URL('../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2?no-inline', import.meta.url)],
      ['500', new URL('../node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2?no-inline', import.meta.url)],
      ['600', new URL('../node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2?no-inline', import.meta.url)],
    ],
    license: interLicense,
  },
  geist: {
    family: 'Eidova Geist',
    faces: [
      ['400', new URL('../node_modules/@fontsource/geist/files/geist-latin-400-normal.woff2?no-inline', import.meta.url)],
      ['500', new URL('../node_modules/@fontsource/geist/files/geist-latin-500-normal.woff2?no-inline', import.meta.url)],
      ['600', new URL('../node_modules/@fontsource/geist/files/geist-latin-600-normal.woff2?no-inline', import.meta.url)],
    ],
    license: geistLicense,
  },
  newsreader: {
    family: 'Eidova Newsreader',
    faces: [['200 800', new URL('../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2?no-inline', import.meta.url)]],
    license: newsreaderLicense,
  },
  'space-grotesk': {
    family: 'Eidova Space Grotesk',
    faces: [
      ['400', new URL('../node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-400-normal.woff2?no-inline', import.meta.url)],
      ['500', new URL('../node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.woff2?no-inline', import.meta.url)],
      ['600', new URL('../node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-600-normal.woff2?no-inline', import.meta.url)],
    ],
    license: spaceGroteskLicense,
  },
  'jetbrains-mono': {
    family: 'Eidova JetBrains Mono',
    faces: [['100 800', new URL('../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?no-inline', import.meta.url)]],
    license: jetbrainsMonoLicense,
  },
  'space-mono': {
    family: 'Eidova Space Mono',
    faces: [
      ['400', new URL('../node_modules/@fontsource/space-mono/files/space-mono-latin-400-normal.woff2?no-inline', import.meta.url)],
      ['700', new URL('../node_modules/@fontsource/space-mono/files/space-mono-latin-700-normal.woff2?no-inline', import.meta.url)],
    ],
    license: spaceMonoLicense,
  },
  doto: {
    family: 'Eidova Doto',
    faces: [
      ['400', new URL('../node_modules/@fontsource/doto/files/doto-latin-400-normal.woff2?no-inline', import.meta.url)],
      ['500', new URL('../node_modules/@fontsource/doto/files/doto-latin-500-normal.woff2?no-inline', import.meta.url)],
      ['600', new URL('../node_modules/@fontsource/doto/files/doto-latin-600-normal.woff2?no-inline', import.meta.url)],
    ],
    license: dotoLicense,
  },
};

async function loadFontFace(source: URL): Promise<string> {
  const response = await fetch(source);
  if (!response.ok) throw new Error('The selected font file could not load.');
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  return `data:font/woff2;base64,${btoa(binary)}`;
}

async function loadFont(id: WebFontId): Promise<EmbeddedFont> {
  const font = fontSources[id];
  const faces = await Promise.all(font.faces.map(async ([weight, source]): Promise<[string, string]> => [weight, await loadFontFace(source)]));
  return { family: font.family, faces, license: font.license };
}

const fontCache = new Map<WebFontId, Promise<EmbeddedFont>>();

export function playgroundFontKey(fontIds: readonly PlaygroundFontId[]): string {
  return [...new Set(fontIds)].filter(id => id !== 'system').sort().join('|');
}

export async function loadPlaygroundFonts(fontIds: readonly PlaygroundFontId[]): Promise<LoadedPlaygroundFonts> {
  const key = playgroundFontKey(fontIds);
  const ids = key ? key.split('|') as WebFontId[] : [];
  const fonts = await Promise.all(ids.map(id => {
    let loading = fontCache.get(id);
    if (!loading) {
      loading = loadFont(id).catch(error => {
        fontCache.delete(id);
        throw error;
      });
      fontCache.set(id, loading);
    }
    return loading;
  }));
  const css = fonts.map(font => {
    const faces = font.faces.map(([weight, source]) => `@font-face{font-family:'${font.family}';font-style:normal;font-weight:${weight};font-display:swap;src:url('${source}') format('woff2')}`).join('\n');
    return `/* ${font.family}: bundled font license\n${font.license}\n*/\n${faces}`;
  }).join('\n');
  return { key, css };
}
