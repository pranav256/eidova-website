import type { DesignSystem, ThemeMode } from './design-catalog';

type Theme = Pick<DesignSystem, 'title' | 'scheme' | 'modes'>;
type Color = [number, number, number, number];
type Lab = [number, number, number];
export type SimilarityBreakdown = Record<'accents' | 'surfaces' | 'text' | 'typography' | 'corners', number>;
export type ThemeSimilarityMatch = { id: string; title: string; score: number; exact: boolean; breakdown: SimilarityBreakdown };
export type ThemeSimilarityPair = { a: string; b: string; score: number; exact: boolean; breakdown: SimilarityBreakdown };
export const themeSimilarityThreshold = 40;
export const themeSimilarityWeights: SimilarityBreakdown = { accents: 55, surfaces: 15, text: 10, typography: 15, corners: 5 };
export const themeSimilarityMethod = 'Estimated token similarity: accents 55%, surfaces 15%, text 10%, declared fonts 15%, corners 5%. Native appearance counts 70%; alternate appearance 30%. Colors use OKLab distance; a distance of 0.25 scores zero. It does not compare layouts, imagery or original components.';

const colorRoles = {
  accents: { '--primary': .65, '--action': .25, '--accent': .1 },
  surfaces: { '--background': .2, '--card': .2, '--secondary': .2, '--muted': .15, '--border': .25 },
  text: { '--foreground': .3, '--card-foreground': .15, '--primary-foreground': .2, '--muted-foreground': .2, '--secondary-foreground': .15 },
};
const fontRoles = { '--font-sans': .5, '--font-display': .4, '--font-mono': .1 };
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const gamma = (value: number) => clamp(value <= .0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - .055);

function parseColor(value: string): Color {
  if (value.startsWith('#')) {
    let hex = value.slice(1);
    if (hex.length === 3 || hex.length === 4) hex = [...hex].map(char => char + char).join('');
    if (!/^[\da-f]{6}([\da-f]{2})?$/i.test(hex)) throw new Error('Unsupported theme color: ' + value);
    return [0, 2, 4, 6].map((offset, index) => index === 3 && hex.length === 6 ? 1 : parseInt(hex.slice(offset, offset + 2), 16) / 255) as Color;
  }
  const match = value.match(/^(oklch|rgba?)\(([^)]+)\)$/);
  if (!match) throw new Error('Unsupported theme color: ' + value);
  const parts = match[2].trim().split(/[\s,/]+/);
  if (match[1].startsWith('rgb')) {
    return parts.slice(0, 3).map(part => parseFloat(part) / (part.endsWith('%') ? 100 : 255)).concat(parts[3] === undefined ? 1 : parseFloat(parts[3]) / (parts[3].endsWith('%') ? 100 : 1)) as Color;
  }
  const lightness = parseFloat(parts[0]) / (parts[0].endsWith('%') ? 100 : 1);
  const chroma = parseFloat(parts[1]) * (parts[1].endsWith('%') ? .004 : 1);
  const hue = parseFloat(parts[2]) * Math.PI / 180;
  const a = chroma * Math.cos(hue), b = chroma * Math.sin(hue);
  const l = (lightness + .3963377774 * a + .2158037573 * b) ** 3;
  const m = (lightness - .1055613458 * a - .0638541728 * b) ** 3;
  const s = (lightness - .0894841775 * a - 1.291485548 * b) ** 3;
  return [gamma(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), gamma(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), gamma(-.0041960863 * l - .7034186147 * m + 1.707614701 * s), parts[3] === undefined ? 1 : parseFloat(parts[3]) / (parts[3].endsWith('%') ? 100 : 1)];
}

function composite(foreground: Color, background: Color): Color {
  return [0, 1, 2].map(index => foreground[index] * foreground[3] + background[index] * (1 - foreground[3])).concat(1) as Color;
}

function toLab(color: Color): Lab {
  const [r, g, b] = color.slice(0, 3).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}

function fontIdentity(stack: string): string {
  return stack.split(',')[0].trim().toLowerCase().replace(/^var\(--font-([\w-]+)\)$/, '$1').replace(/["']/g, '').replace(/-var$| variable$/g, '').replace(/^geist-sans$|^geistsans$|^geist sans$/, 'geist').replace(/^-apple-system$|^blinkmacsystemfont$|^ui-sans-serif$|^system-ui$/, 'system sans');
}

function features(theme: Theme) {
  const palette = (mode: ThemeMode) => {
    const values = { ...theme.modes[mode].tokens, ...theme.modes[mode].siteOverrides };
    const background = composite(parseColor(values['--background']), [1, 1, 1, 1]);
    const colors = Object.fromEntries(Object.values(colorRoles).flatMap(group => Object.keys(group)).map(role => {
      const surface = role === '--primary-foreground' ? '--primary' : role === '--card-foreground' ? '--card' : role === '--secondary-foreground' ? '--secondary' : '--background';
      const underlay = surface === '--background' ? background : composite(parseColor(values[surface]), background);
      return [role, toLab(composite(parseColor(values[role] ?? values['--primary']), underlay))];
    })) as Record<string, Lab>;
    return {
      colors,
      fonts: Object.fromEntries(Object.keys(fontRoles).map(role => [role, fontIdentity(values[role] ?? values['--font-sans'])])),
      radius: Math.min(64, parseFloat(values['--radius']) * (values['--radius'].endsWith('rem') ? 16 : 1)),
      values,
    };
  };
  const modes = { light: palette('light'), dark: palette('dark') };
  const fingerprint = JSON.stringify([theme.scheme, ...(['light', 'dark'] as const).map(mode => Object.entries(modes[mode].values).sort(([a], [b]) => a.localeCompare(b)))]);
  return { native: modes[theme.scheme], alternate: modes[theme.scheme === 'light' ? 'dark' : 'light'], fingerprint };
}

function compareFeatures(a: ReturnType<typeof features>, b: ReturnType<typeof features>) {
  const compare = (left: typeof a.native, right: typeof b.native): SimilarityBreakdown => ({
    ...Object.fromEntries(Object.entries(colorRoles).map(([group, roles]) => [group, Object.entries(roles).reduce((score, [role, weight]) => {
      const x = left.colors[role], y = right.colors[role];
      return score + weight * clamp(1 - Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) / .25);
    }, 0)])) as Pick<SimilarityBreakdown, 'accents' | 'surfaces' | 'text'>,
    typography: Object.entries(fontRoles).reduce((score, [role, weight]) => score + weight * Number(left.fonts[role] === right.fonts[role]), 0),
    corners: clamp(1 - Math.abs(left.radius - right.radius) / 16),
  });
  const native = compare(a.native, b.native), alternate = compare(a.alternate, b.alternate);
  const raw = Object.fromEntries(Object.keys(native).map(key => [key, native[key as keyof SimilarityBreakdown] * .7 + alternate[key as keyof SimilarityBreakdown] * .3])) as SimilarityBreakdown;
  const exact = a.fingerprint === b.fingerprint;
  const score = exact ? 100 : Math.min(99, Math.round(Object.entries(themeSimilarityWeights).reduce((sum, [key, weight]) => sum + raw[key as keyof SimilarityBreakdown] * weight, 0)));
  return { score, exact, breakdown: Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, Math.round(value * 100)])) as SimilarityBreakdown };
}

/** Build once per catalog; an exact group means identical effective tokens in both modes. */
export function createThemeSimilarityIndex(themes: Record<string, Theme>) {
  const entries = Object.entries(themes).map(([id, theme]) => ({ id, title: theme.title, ...features(theme) }));
  const byId = new Map(entries.map(entry => [entry.id, [] as ThemeSimilarityMatch[]]));
  const groups = new Map<string, string[]>();
  const pairs: ThemeSimilarityPair[] = [];
  for (const [index, a] of entries.entries()) {
    groups.set(a.fingerprint, [...(groups.get(a.fingerprint) ?? []), a.id]);
    for (const b of entries.slice(index + 1)) {
      const result = compareFeatures(a, b);
      byId.get(a.id)!.push({ id: b.id, title: b.title, ...result });
      byId.get(b.id)!.push({ id: a.id, title: a.title, ...result });
      if (result.score >= themeSimilarityThreshold) pairs.push({ a: a.id, b: b.id, ...result });
    }
  }
  for (const matches of byId.values()) matches.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  pairs.sort((a, b) => b.score - a.score || a.a.localeCompare(b.a) || a.b.localeCompare(b.b));
  const exactGroups = [...groups.values()].filter(ids => ids.length > 1).map(ids => ({ owner: ids[0], ids }));
  return {
    pairs,
    exactGroups,
    matches: (id: string, minimum = themeSimilarityThreshold) => byId.get(id)?.filter(match => match.score >= minimum) ?? [],
    compare: (a: string, b: string) => byId.get(a)?.find(match => match.id === b),
    exactOwner: (id: string) => exactGroups.find(group => group.ids.includes(id))?.owner ?? (byId.has(id) ? id : undefined),
  };
}
