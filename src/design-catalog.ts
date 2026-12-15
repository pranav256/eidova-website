import palettes from './catalog-themes.json' with { type: 'json' };

export const defaultDesignSystemId = 'cosmic';
export type ThemeMode = 'dark' | 'light';
export type Palette = { adapted: boolean; tokens: Record<string, string>; siteOverrides: Record<string, string> };
export const sitePalettes: Record<ThemeMode, Palette> = palettes.cosmic.modes;
export type DesignSystem = {
  id: string;
  title: string;
  scheme: ThemeMode;
  modes: Record<ThemeMode, Palette>;
  category?: string;
  source?: 'registry' | 'bundled';
  componentSource?: string;
  targets?: string[];
  sourceUri?: string;
  sourceTokenUri?: string;
  license?: string;
  sourcePreviewUrl?: string;
};

export const designSystems = Object.fromEntries(Object.entries(palettes).map(([id, palette]) => [id, { ...palette, id }])) as Record<string, DesignSystem>;

export function resolveDesignSystemId(id: string | null): string | null {
  if (!id) return null;
  return Object.hasOwn(designSystems, id) ? id : null;
}
