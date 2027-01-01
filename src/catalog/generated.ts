import brand from '../brand.json';
import { themeDetailHref, type ThemeRecord } from './model';
import { parseSiteTheme } from '../site-theme/assets';

type GeneratedThemeEntry = {
  id: string;
  title: string;
  classification: 'website' | 'system';
  status: 'inherited' | 'implemented' | 'verified';
  revision: string | null;
  concept: ThemeRecord['concept'] | null;
  design: {
    summary: string; composition: string[];
    typography: { body: string; display: string; mono?: string; index?: string; selection?: string; measures?: string };
    palette: Record<string, string>; materials: string[]; useCases: string[];
  } | null;
  provenance: {
    author: string; license: string; redistributionNotes: string; retainedNotices: string[];
    upstream: { source: string; url?: string; license: string; files: string[]; notices: string[]; note?: string }[];
  } | null;
  manifestUrl: string | null;
  previewUrl: string | null;
  downloadUrl: string | null;
  siteTheme: { id: string; title: string; revision: string; layout: string; css: string; fonts: string[]; status: 'original' } | null;
  screenshots: {
    sourceRevision: string; view: 'standalone' | 'eidova'; mode: 'light' | 'dark';
    viewport: { width: number; height: number; deviceScaleFactor: number }; url: string;
    bytes: number; sha256: string;
  }[];
  verification: { integrity: 'pending' | 'passed'; standalone: 'unreviewed' | 'passed'; eidova: 'unreviewed' | 'passed'; humanApproved: false };
};

export type GeneratedThemeIndex = { schemaVersion: 1; revision: string; entries: GeneratedThemeEntry[] };

export function isRevisionAsset(url: unknown, id: string, revision: string): url is string {
  if (typeof url !== 'string' || !url.startsWith(`/theme-assets/${id}/${revision}/`)) return false;
  return !/[\\\x00-\x20%?#]/.test(url) && url.split('/').slice(1).every(part => part && part !== '.' && part !== '..');
}

export function mergeGeneratedThemes(retained: readonly ThemeRecord[], value: unknown, screenshotsPolicy: 'strict' | 'runtime' = 'strict'): ThemeRecord[] {
  const index = value as GeneratedThemeIndex;
  if (!index || index.schemaVersion !== 1 || !/^[a-f0-9]{64}$/.test(index.revision) || !Array.isArray(index.entries)) throw new Error('Invalid generated theme catalog.');
  const byId = new Map(index.entries.map(entry => [entry.id, entry]));
  if (byId.size !== retained.length || index.entries.length !== retained.length || retained.some(theme => !byId.has(theme.id))) throw new Error('Generated theme catalog must preserve every original identity exactly once.');

  return retained.map((theme): ThemeRecord => {
    const entry = byId.get(theme.id)!;
    if (entry.classification !== theme.kind) throw new Error(`Generated classification changed for ${theme.id}.`);
    if (entry.status === 'inherited') return theme;
    if (!['implemented', 'verified'].includes(entry.status) || !entry.revision || !/^[a-f0-9]{64}$/.test(entry.revision)
      || !entry.concept || !entry.design || !entry.provenance || entry.verification?.integrity !== 'passed') throw new Error(`Incomplete versioned source metadata for ${theme.id}.`);
    const revision = entry.revision;
    if (![entry.previewUrl, entry.manifestUrl, entry.downloadUrl].every(url => isRevisionAsset(url, theme.id, revision))) throw new Error(`Mixed source revisions for ${theme.id}.`);
    const sourceRoot = `/theme-assets/${theme.id}/${revision}/source/`;
    if (!entry.previewUrl!.startsWith(sourceRoot) || entry.manifestUrl !== `/theme-assets/${theme.id}/${revision}/manifest.json`
      || entry.downloadUrl !== `/theme-assets/${theme.id}/${revision}/source.tar.gz`) throw new Error(`Unexpected artifact locations for ${theme.id}.`);
    if (entry.siteTheme && (entry.siteTheme.id !== theme.id || entry.siteTheme.revision !== revision)) throw new Error(`Mixed site-theme revision for ${theme.id}.`);
    const siteTheme = entry.siteTheme ? parseSiteTheme(entry.siteTheme, theme.id) : null;
    if (entry.siteTheme && !siteTheme) throw new Error(`Unsupported site-theme descriptor for ${theme.id}.`);
    if (!siteTheme && entry.verification.eidova === 'passed') throw new Error(`Missing reviewed site-theme for ${theme.id}.`);
    const strict = screenshotsPolicy === 'strict';
    const screenshots = Array.isArray(entry.screenshots) ? entry.screenshots.filter(shot => shot && shot.sourceRevision === revision && isRevisionAsset(shot.url, theme.id, revision)
      && ['standalone', 'eidova'].includes(shot.view) && ['light', 'dark'].includes(shot.mode)
      && typeof shot.sha256 === 'string' && /^[a-f0-9]{64}$/.test(shot.sha256) && Number.isSafeInteger(shot.bytes) && shot.bytes >= 1 && shot.bytes <= 10 * 1024 * 1024
      && new RegExp(`/screenshots/${shot.sha256}\\.(?:png|jpe?g|webp|avif)$`).test(shot.url)
      && shot.viewport && [shot.viewport.width, shot.viewport.height, shot.viewport.deviceScaleFactor].every(value => Number.isFinite(value) && value > 0)) : [];
    if (strict && (!Array.isArray(entry.screenshots) || screenshots.length !== entry.screenshots.length)) throw new Error(`Invalid or stale screenshots for ${theme.id}.`);
    if (entry.verification.humanApproved !== false || !['unreviewed', 'passed'].includes(entry.verification.standalone)
      || !['unreviewed', 'passed'].includes(entry.verification.eidova)) throw new Error(`Invalid review metadata for ${theme.id}.`);
    const reviews = { standalone: entry.verification.standalone, eidova: entry.verification.eidova, humanApproved: false as const };
    for (const view of ['standalone', 'eidova'] as const) {
      if (reviews[view] === 'passed' && !screenshots.some(shot => shot.view === view)) {
        if (strict) throw new Error(`Missing rendered evidence for ${theme.id}.`);
        reviews[view] = 'unreviewed';
      }
    }
    const { typography } = entry.design;
    const rendered = reviews.standalone === 'passed' && reviews.eidova === 'passed';
    if (strict && entry.status === 'verified' && !rendered) throw new Error(`Missing rendered evidence for ${theme.id}.`);
    return {
      ...theme,
      title: entry.title,
      category: siteTheme ? siteTheme.layout[0].toUpperCase() + siteTheme.layout.slice(1) : theme.category,
      description: entry.design.summary,
      concept: entry.concept,
      siteTheme: siteTheme ?? undefined,
      resourceKind: 'websites',
      sourceUri: `design://websites/${theme.id}/${revision}`,
      sourceHref: themeDetailHref(theme.id) + '/source',
      manifestHref: entry.manifestUrl!,
      previewHref: entry.previewUrl!,
      downloadHref: entry.downloadUrl!,
      entrypoint: entry.previewUrl!.slice(sourceRoot.length),
      fileCount: undefined,
      design: {
        summary: entry.design.summary,
        composition: entry.design.composition,
        typography: [
          `Display: ${typography.display}`,
          `Body: ${typography.body}`,
          ...(typography.mono ? [`Code and data: ${typography.mono}`] : []),
          ...(typography.index ? [`Index: ${typography.index}`] : []),
          ...(typography.selection ? [`Selection: ${typography.selection}`] : []),
          ...(typography.measures ? [`Measurements: ${typography.measures}`] : []),
        ],
        palette: Object.entries(entry.design.palette).map(([name, value]) => ({ name, value })),
        materials: entry.design.materials,
        useCases: entry.design.useCases,
        adaptation: [],
      },
      provenance: {
        author: entry.provenance.author,
        license: entry.provenance.license,
        note: entry.provenance.redistributionNotes,
        references: [
          { label: 'Versioned source manifest', href: entry.manifestUrl! },
          ...entry.provenance.retainedNotices.map(path => ({ label: `Notice: ${path}`, href: sourceRoot + path })),
          ...entry.provenance.upstream.filter(upstream => upstream.url && /^https?:\/\//.test(upstream.url)).map(upstream => ({ label: `${upstream.source} · ${upstream.license}`, href: upstream.url! })),
        ],
      },
      implementation: {
        status: rendered ? entry.status : 'implemented',
        revision,
        adapterAvailable: Boolean(siteTheme),
        rendered,
        reviews,
        screenshots: screenshots.map(shot => ({
          url: shot.url,
          alt: `${shot.view === 'standalone' ? `${entry.concept!.name} standalone website` : `${brand.name} with the ${entry.title} appearance`} in ${shot.mode} mode`,
          caption: `${shot.view === 'standalone' ? `${entry.concept!.name} standalone website` : `${brand.name} with the ${entry.title} appearance`} in ${shot.mode} mode, captured at ${shot.viewport.width} × ${shot.viewport.height} CSS pixels, device pixel ratio ${shot.viewport.deviceScaleFactor}. ${entry.verification[shot.view] === 'passed' ? 'Internal review recorded for this revision.' : 'Internal review pending for this revision.'} Human visual approval is not recorded.`,
          retained: false,
          sourceRevision: revision, view: shot.view, mode: shot.mode, viewport: shot.viewport,
          bytes: shot.bytes, sha256: shot.sha256,
        })),
      },
    };
  }).sort((a, b) => (a.concept?.name ?? a.title).localeCompare(b.concept?.name ?? b.title) || a.id.localeCompare(b.id));
}
