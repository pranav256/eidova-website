import { createHash } from 'node:crypto';
import { isRevisionAsset } from './generated';
import type { ThemeRecord, ThemeSourceFile, ThemeSourceLink } from './model';

type SourceProvenance = {
  author: string; license: string; authored: string[]; redistributionNotes: string; retainedNotices: string[];
  upstream: { source: string; url?: string; license: string; note?: string; files: string[]; notices: string[] }[];
  assets: { path: string; author: string; license: string; source?: string; notice?: string }[];
};
type DetailManifest = {
  id: string; revision: string; entrypoint: string;
  files: { path: string; bytes: number; sha256: string }[];
  documentation: { setup: string; design: string };
  provenance: SourceProvenance;
};

export const MAX_INLINE_DESIGN_GUIDE_BYTES = 96_000;

export function projectThemeDetail(theme: ThemeRecord, value: unknown): ThemeRecord {
  const manifest = value as DetailManifest;
  const revision = theme.implementation.revision;
  if (!revision || manifest?.id !== theme.id || manifest.revision !== revision || !Array.isArray(manifest.files)
    || manifest.files.length > 513) throw new Error(`Source manifest does not match ${theme.id}.`);
  const sourceRoot = `/theme-assets/${theme.id}/${revision}/source/`;
  if (theme.previewHref !== sourceRoot + manifest.entrypoint) throw new Error(`Source entrypoint does not match ${theme.id}.`);
  const sourceFiles: ThemeSourceFile[] = manifest.files.map(file => {
    const href = sourceRoot + file.path;
    if (!isRevisionAsset(href, theme.id, revision) || !Number.isSafeInteger(file.bytes) || file.bytes < 0 || !/^[a-f0-9]{64}$/.test(file.sha256)) throw new Error(`Invalid source member for ${theme.id}.`);
    return { ...file, href };
  });
  const byPath = new Map(sourceFiles.map(file => [file.path, file]));
  if (byPath.size !== sourceFiles.length) throw new Error(`Duplicate source member for ${theme.id}.`);
  function member(path: string): ThemeSourceLink {
    const file = byPath.get(path);
    if (!file) throw new Error(`Source member is missing for ${theme.id}: ${path}`);
    return { path, href: file.href };
  }
  member(manifest.entrypoint);
  const setup = member(manifest.documentation?.setup);
  const guide = member(manifest.documentation?.design);
  const provenance = manifest.provenance;
  if (!provenance || provenance.author !== theme.provenance.author || provenance.license !== theme.provenance.license
    || provenance.redistributionNotes !== theme.provenance.note || !Array.isArray(provenance.authored) || !Array.isArray(provenance.upstream)
    || !Array.isArray(provenance.assets) || !Array.isArray(provenance.retainedNotices)) throw new Error(`Source provenance does not match ${theme.id}.`);
  const authored = provenance.authored.map(member);
  const upstream = provenance.upstream.map(source => ({
    source: source.source, license: source.license, note: source.note,
    ...(source.url && /^https?:\/\//.test(source.url) ? { url: source.url } : {}),
    files: source.files.map(member), notices: source.notices.map(member),
  }));
  const assets = provenance.assets.map(asset => ({
    ...member(asset.path), author: asset.author, license: asset.license, source: asset.source,
    ...(asset.notice ? { notice: member(asset.notice) } : {}),
  }));
  const notices = [...new Set([
    ...provenance.retainedNotices,
    ...sourceFiles.filter(file => /(?:^|\/)(?:[^/]*[-_.])?(?:licen[sc]e|notice|ofl)(?:[-_.]|$)/i.test(file.path)).map(file => file.path),
    ...upstream.flatMap(source => source.notices.map(notice => notice.path)),
    ...assets.flatMap(asset => asset.notice ? [asset.notice.path] : []),
  ])].map(member);
  const { guide: _previousGuide, ...design } = theme.design;
  return {
    ...theme, design, resourceKind: 'websites', sourceUri: `design://websites/${theme.id}/${revision}`,
    entrypoint: manifest.entrypoint, sourceFiles, fileCount: sourceFiles.length,
    setupHref: setup.href, designGuideHref: guide.href,
    provenance: { ...theme.provenance, authored, notices, upstream, assets },
  };
}

export function attachDesignGuide(theme: ThemeRecord, bytes: Uint8Array): ThemeRecord {
  const file = theme.sourceFiles?.find(file => file.href === theme.designGuideHref);
  if (!file || file.bytes !== bytes.byteLength || createHash('sha256').update(bytes).digest('hex') !== file.sha256) throw new Error(`Design guide bytes do not match ${theme.id}.`);
  if (file.bytes > MAX_INLINE_DESIGN_GUIDE_BYTES) return theme;
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/\r\n/g, '\n');
  const sections: { heading?: string; paragraphs: string[] }[] = [{ paragraphs: [] }];
  for (const block of text.split(/\n\s*\n/)) {
    const content = block.trim();
    if (!content) continue;
    if (/^# [^\n]+$/.test(content)) continue;
    const heading = content.match(/^#{2,6}\s+([^\n]+)$/);
    if (heading) sections.push({ heading: heading[1], paragraphs: [] });
    else sections[sections.length - 1].paragraphs.push(content);
  }
  return { ...theme, design: { ...theme.design, guide: { href: file.href, path: file.path, sections: sections.filter(section => section.paragraphs.length || section.heading) } } };
}
