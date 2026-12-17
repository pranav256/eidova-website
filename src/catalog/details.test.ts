import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { attachDesignGuide, projectThemeDetail } from './details';
import { getRetainedThemes } from './retained';
import type { ThemeRecord } from './model';

const revision = 'a'.repeat(64);
const guide = Buffer.from('# An authored example\n\n## Adaptation\n\nKeep the publication index attached to its real content.\n\nUse the original font notice when redistributing fonts.\n\n## Evidence\n\nSource inspection does not establish rendered approval.\n', 'utf8');
const provenance = {
  author: 'Recorded source author', license: 'MIT', authored: ['index.html', 'DESIGN.md', 'LICENSE'],
  redistributionNotes: 'The original page is MIT; retained font software has its own notice.',
  retainedNotices: ['font/OFL.txt'],
  upstream: [{ source: 'A retained palette without a recorded repository URL', license: 'Apache-2.0', note: 'Exact palette retained; composition is newly authored.', files: ['tokens.css'], notices: ['UPSTREAM-LICENSE'] }],
  assets: [{ path: 'font/body.woff2', author: 'Recorded font authors', license: 'OFL-1.1', source: 'Recorded upstream font source', notice: 'font/OFL.txt' }],
};

function fixture() {
  const theme: ThemeRecord = {
    ...getRetainedThemes().find(theme => theme.id === 'kami')!,
    resourceKind: 'websites',
    previewHref: `/theme-assets/kami/${revision}/source/index.html`,
    provenance: { author: provenance.author, license: provenance.license, note: provenance.redistributionNotes, references: [] },
    implementation: { status: 'implemented', revision, adapterAvailable: true, rendered: false, screenshots: [] },
  };
  const paths = ['index.html', 'README.md', 'DESIGN.md', 'LICENSE', 'UPSTREAM-LICENSE', 'tokens.css', 'font/body.woff2', 'font/OFL.txt'];
  const manifest = {
    id: 'kami', revision, entrypoint: 'index.html', documentation: { setup: 'README.md', design: 'DESIGN.md' }, provenance: structuredClone(provenance),
    files: paths.map(path => ({ path, bytes: path === 'DESIGN.md' ? guide.length : 20, sha256: path === 'DESIGN.md' ? createHash('sha256').update(guide).digest('hex') : 'b'.repeat(64) })),
  };
  return { theme, manifest };
}

test('selected detail retains upstream notes without URLs and credits each asset under its own notice', () => {
  const { theme, manifest } = fixture();
  const detail = projectThemeDetail(theme, manifest);
  assert.equal(detail.provenance.author, provenance.author);
  assert.equal(detail.provenance.license, 'MIT');
  assert.deepEqual(detail.provenance.authored, provenance.authored.map(path => ({ path, href: `/theme-assets/kami/${revision}/source/${path}` })));
  assert.equal(detail.provenance.upstream?.[0].source, provenance.upstream[0].source);
  assert.equal(detail.provenance.upstream?.[0].note, provenance.upstream[0].note);
  assert.equal(detail.provenance.upstream?.[0].url, undefined);
  assert.equal(detail.provenance.assets?.[0].author, 'Recorded font authors');
  assert.equal(detail.provenance.assets?.[0].license, 'OFL-1.1');
  assert.equal(detail.provenance.assets?.[0].notice?.href, `/theme-assets/kami/${revision}/source/font/OFL.txt`);
  assert.ok(detail.provenance.notices?.some(notice => notice.path === 'LICENSE'));
  assert.ok(detail.provenance.notices?.some(notice => notice.path === 'UPSTREAM-LICENSE'));
  assert.equal(detail.fileCount, manifest.files.length);
  assert.equal(detail.implementation.rendered, false);
  assert.deepEqual(detail.implementation.screenshots, []);
});

test('source-authored adaptation guidance is rendered only from byte-matched selected revision content', () => {
  const { theme, manifest } = fixture();
  const detail = attachDesignGuide(projectThemeDetail(theme, manifest), guide);
  assert.equal(detail.design.guide?.href, `/theme-assets/kami/${revision}/source/DESIGN.md`);
  assert.equal(detail.design.guide?.sections[0].heading, 'Adaptation');
  assert.deepEqual(detail.design.guide?.sections[0].paragraphs, ['Keep the publication index attached to its real content.', 'Use the original font notice when redistributing fonts.']);
  assert.equal(detail.design.guide?.sections[1].paragraphs[0], 'Source inspection does not establish rendered approval.');
  assert.throws(() => attachDesignGuide(detail, Buffer.from(guide.toString().replace('real content', 'fake content'))), /Design guide bytes do not match/);
});

test('detail projection rejects a different revision, changed authorship, missing notice and unindexed guide', () => {
  const { theme, manifest } = fixture();
  assert.throws(() => projectThemeDetail(theme, { ...manifest, revision: 'c'.repeat(64) }), /manifest does not match/);
  assert.throws(() => projectThemeDetail(theme, { ...manifest, provenance: { ...manifest.provenance, author: 'Different author' } }), /provenance does not match/);
  assert.throws(() => projectThemeDetail(theme, { ...manifest, files: manifest.files.filter(file => file.path !== 'font/OFL.txt') }), /Source member is missing/);
  assert.throws(() => projectThemeDetail(theme, { ...manifest, documentation: { ...manifest.documentation, design: '../other/DESIGN.md' } }), /Source member is missing/);
  assert.throws(() => projectThemeDetail(theme, { ...manifest, files: [...manifest.files, manifest.files[0]] }), /Duplicate source member/);
});

test('detail projection binds agent retrieval and removes a guide carried from another source revision', () => {
  const { theme, manifest } = fixture();
  theme.sourceUri = 'design://websites/kami/obsolete';
  theme.design.guide = { href: '/obsolete/DESIGN.md', path: 'DESIGN.md', sections: [{ paragraphs: ['Obsolete guidance'] }] };
  const detail = projectThemeDetail(theme, manifest);
  assert.equal(detail.sourceUri, `design://websites/kami/${revision}`);
  assert.equal(detail.resourceKind, 'websites');
  assert.equal(detail.design.guide, undefined);
  assert.equal(theme.design.guide.sections[0].paragraphs[0], 'Obsolete guidance');
  assert.equal(attachDesignGuide(detail, guide).design.guide?.href, `/theme-assets/kami/${revision}/source/DESIGN.md`);
});

test('detail projection rejects a manifest whose entrypoint disagrees with the selected preview', () => {
  const { theme, manifest } = fixture();
  const other = { ...manifest, entrypoint: 'other.html', files: [...manifest.files, { path: 'other.html', bytes: 20, sha256: 'b'.repeat(64) }] };
  assert.throws(() => projectThemeDetail(theme, other), /Source entrypoint does not match/);
  assert.throws(() => projectThemeDetail({ ...theme, previewHref: `/theme-assets/kami/${'c'.repeat(64)}/source/index.html` }, manifest), /Source entrypoint does not match/);
});
