import palettes from './catalog-themes.json';
import resources from './resource-catalog.json';
import consolidations from './theme-consolidations.json';

export type ResourceEntry = typeof resources.entries[number];
export type ThemeMode = 'dark' | 'light';
type Palette = { adapted: boolean; tokens: Record<string, string>; siteOverrides: Record<string, string> };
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
  resource?: ResourceEntry;
};

// The generated palette and source snapshots meet here; every consumer uses this identity.
const sourceSystems = new Map(resources.entries.filter(entry => entry.kind === 'design-systems').map(entry => [entry.id, entry]));
export const designSystems = Object.fromEntries(Object.entries(palettes).map(([id, palette]) => {
  const resource = sourceSystems.get(id);
  return [id, { ...palette, id, category: resource?.category ?? palette.category, license: resource?.license ?? palette.license, ...(resource ? { resource } : {}) }];
})) as Record<string, DesignSystem>;

export const resourceLibrary = resources;

export function resolveDesignSystemId(id: string | null): string | null {
  if (!id) return null;
  const canonical = Object.hasOwn(consolidations, id) ? (consolidations as Record<string, string>)[id] : id;
  return Object.hasOwn(designSystems, canonical) ? canonical : null;
}
