import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getRetainedThemes } from './retained';
import type { ThemeRecord } from './model';
import { isRevisionAsset, mergeGeneratedThemes, type GeneratedThemeIndex } from './generated';

const retained = getRetainedThemes();
const revision = 'a'.repeat(64);
type Entry = GeneratedThemeIndex['entries'][number];

function index(): GeneratedThemeIndex {
  return {
    schemaVersion: 1,
    revision: 'b'.repeat(64),
    entries: retained.map(theme => ({
      id: theme.id, title: theme.title, classification: theme.kind, status: 'inherited', revision: null,
      concept: null, design: null, provenance: null, manifestUrl: null, previewUrl: null, downloadUrl: null,
      siteTheme: null, screenshots: [], verification: { integrity: 'pending', standalone: 'unreviewed', artulo: 'unreviewed', humanApproved: false },
    })),
  };
}

function original(value: GeneratedThemeIndex, id: string): Entry {
  const entry = value.entries.find(entry => entry.id === id)!;
  const prefix = `/theme-assets/${id}/${revision}/`;
  Object.assign(entry, {
    status: 'implemented', revision,
    concept: { name: 'A supplied original concept', audience: 'A recorded audience', purpose: 'A recorded purpose', primaryAction: 'A recorded action' },
    design: { summary: 'A supplied design description.', composition: ['A recorded composition decision.'], typography: { body: 'system-ui', display: 'Georgia' }, palette: { background: '#ffffff' }, materials: ['Paper'], useCases: ['Research publications'] },
    provenance: { author: 'Artulo', license: 'MIT', redistributionNotes: 'Original source; no third-party imagery.', retainedNotices: ['LICENSE.txt'], upstream: [] },
    manifestUrl: prefix + 'manifest.json', previewUrl: prefix + 'source/index.html', downloadUrl: prefix + 'source.tar.gz',
    siteTheme: { id, title: entry.title, revision, layout: 'editorial', css: prefix + 'source/artulo.css', fonts: [], status: 'original' }, verification: { integrity: 'passed', standalone: 'unreviewed', artulo: 'unreviewed', humanApproved: false },
  });
  return entry;
}

test('versioned projection activates only authored entries and leaves every other identity truthful', () => {
  const generated = index();
  original(generated, 'kami');
  const merged = mergeGeneratedThemes(retained, generated);
  assert.equal(merged.length, 452);
  const kami = merged.find(theme => theme.id === 'kami')!;
  assert.equal(kami.implementation.status, 'implemented');
  assert.equal(kami.implementation.rendered, false);
  assert.equal(kami.implementation.adapterAvailable, true);
  assert.equal(kami.entrypoint, 'index.html');
  assert.equal(kami.sourceHref, '/themes/kami/source');
  assert.equal(kami.sourceUri, `design://websites/kami/${revision}`);
  assert.equal(kami.downloadHref, `/theme-assets/kami/${revision}/source.tar.gz`);
  assert.equal(kami.description, 'A supplied design description.');
  assert.equal(kami.design.summary, 'A supplied design description.');
  assert.equal(kami.provenance.author, 'Artulo');
  assert.equal(merged.filter(theme => theme.implementation.status === 'pending').length, 451);
  assert.deepEqual(kami.implementation.screenshots, []);
});

test('authored source without an adapter cannot inherit a retained appearance or claim an Artulo review', () => {
  const generated = index();
  const entry = original(generated, 'kami');
  const legacy = retained.map<ThemeRecord>(theme => theme.id === 'kami' ? {
    ...theme, siteTheme: { ...entry.siteTheme!, layout: 'editorial', title: 'Retained appearance' },
  } : theme);
  entry.siteTheme = null;
  const theme = mergeGeneratedThemes(legacy, generated).find(theme => theme.id === 'kami')!;
  assert.equal(theme.siteTheme, undefined);
  assert.equal(theme.implementation.adapterAvailable, false);
  assert.equal(theme.sourceUri, `design://websites/kami/${revision}`);
  entry.verification.artulo = 'passed';
  assert.throws(() => mergeGeneratedThemes(legacy, generated), /Missing reviewed site-theme/);
});

test('capture labels distinguish the original concept from Artulo and do not turn captures into approval', () => {
  const generated = index();
  const entry = original(generated, 'kami');
  entry.title = 'Catalog theme identity';
  entry.concept!.name = 'Original publication';
  entry.screenshots = (['standalone', 'artulo'] as const).map((view, index) => ({
    sourceRevision: revision, view, mode: 'dark', viewport: { width: 390, height: 844, deviceScaleFactor: 2 },
    url: `/theme-assets/kami/${revision}/screenshots/${String(index + 1).repeat(64)}.webp`,
    sha256: String(index + 1).repeat(64), bytes: 100,
  }));
  let theme = mergeGeneratedThemes(retained, generated).find(theme => theme.id === 'kami')!;
  assert.equal(theme.implementation.screenshots[0].alt, 'Original publication standalone website in dark mode');
  assert.equal(theme.implementation.screenshots[1].alt, 'Artulo with the Catalog theme identity appearance in dark mode');
  assert.ok(theme.implementation.screenshots.every(shot => /Internal review pending/.test(shot.caption) && /Human visual approval is not recorded/.test(shot.caption)));
  assert.equal(theme.implementation.rendered, false);
  entry.verification.standalone = 'passed';
  theme = mergeGeneratedThemes(retained, generated).find(theme => theme.id === 'kami')!;
  assert.match(theme.implementation.screenshots[0].caption, /Internal review recorded/);
  assert.match(theme.implementation.screenshots[1].caption, /Internal review pending/);
  assert.equal(theme.implementation.rendered, false);
});

test('inherited detail copy uses distinct recorded design notes and keeps unimplemented status explicit', () => {
  const generated = index();
  original(generated, 'kami');
  const merged = mergeGeneratedThemes(retained, generated);
  const botanics = merged.find(theme => theme.id === 'draft-aster-botanics')!;
  const ceramics = merged.find(theme => theme.id === 'draft-baseline-artistic')!;
  const incomplete = merged.find(theme => theme.id === 'draft-baseline-airbnb')!;
  const expected = [
    ['draft-after-hours-pass', /creative-practice dispenser/i, /physical focal object/i, undefined, /brushed foil/i, undefined],
    ['draft-antimetal-pages', /Signalway observability demo/i, /framed investigation/i, undefined, /mist or navy canvases/i, undefined],
    ['draft-arc-cabinet', /illustrated study library/i, /curved exhibition/i, undefined, /graphite exhibition field/i, undefined],
    ['draft-attention-index', /local reading desk/i, /framed reading window/i, undefined, /stone\/ivory/i, undefined],
    ['draft-beam-wayfinding', /optical archive/i, /centered bounded optic/i, undefined, /brushed silver actions/i, undefined],
    ['draft-bloom-collective', /cooperative careers page/i, /values plates/i, undefined, /pearlescent rims/i, undefined],
    ['draft-brief-current', /local writing study/i, /right-weighted writing well/i, undefined, /pearl\/sage/i, undefined],
    ['draft-cartridge-shelf', /tactile library/i, /five-object tray/i, undefined, /molded shell corners/i, undefined],
    ['draft-deepsec-lab', /sample-only security review desk/i, /concentric radar/i, undefined, /blue signal marks/i, undefined],
    ['draft-fieldpass', /workshop-proof workbench/i, /two-column workbench/i, undefined, /iris or plum canvases/i, undefined],
    ['draft-factory-control', /Northstar factory overview/i, /equipment drawing/i, undefined, /ivory\/porcelain/i, undefined],
    ['draft-dayframe', /quiet reading room/i, /focal sash window/i, undefined, /warm plaster/i, undefined],
    ['draft-afterimage', /graphic concept-study portfolio/i, /physical monitor stage/i, /fixed Inter/i, /metallic bevels/i, /concept collections/i],
    ['draft-attic-atlas', /isometric-room portfolio/i, /interactive isometric room/i, /Georgia italic/i, /warm paper/i, /room-index portfolios/i],
    ['draft-ember-relay', /cinematic local commerce study/i, /illustrated collection/i, /tabular dollar values/i, /slate enclosures/i, /commerce interaction studies/i],
    ['draft-evening-glass', /evening invitation page/i, /centered invitation/i, /Inter 400\/500\/600/i, /saturated blue glass/i, /invitation-response studies/i],
    ['draft-facet-room', /material-study room/i, /interlocking panes/i, /vector export fallback/i, /blue-black or mineral-grey/i, /material explorations/i],
    ['draft-fieldbreak', /daily-closeout tool/i, /three-prompt editor/i, /numbered prompts/i, /warm ivory plastic/i, /daily reflection/i],
    ['draft-flow-room', /visual-practice gallery/i, /searchable multi-view study gallery/i, /Inter 400\/500\/600/i, /warm-neutral or charcoal-green/i, /visual-study archives/i],
    ['draft-folio-depth', /perspective exhibition portfolio/i, /perspective exhibition wall/i, /large display headings/i, /pale grey-green wall/i, /indexed exhibitions/i],
    ['draft-folio-pass', /project-route portfolio/i, /three-study index/i, /tabular numerals/i, /perforated cardstock/i, /case-study readers/i],
    ['draft-frostline', /card-control laboratory/i, /frosted-card stage/i, /responsive headline/i, /lavender frost/i, /card-rule demonstrations/i],
    ['draft-gatherform', /visual notebook/i, /twelve-study light table/i, /regular headings/i, /sage-grey substrate/i, /visual collections/i],
    ['draft-ghost-ticket', /quiet-hour invitation desk/i, /invitation desk/i, /sample codes/i, /matte cushioned paper/i, /invitation studies/i],
    ['draft-libraries-dev', /component observatory/i, /searchable four-specimen collection/i, /compact medium display/i, /porcelain or near-black plates/i, /component catalogues/i],
    ['draft-morphic-wayfinding', /Wayline recovery page/i, /numbered guide index/i, /bounded recovery/i, /pale mineral stock/i, /guide libraries/i],
    ['draft-mason-index', /Small practice index/i, /paper index/i, /tabular numeric summaries/i, /Warm paper/i, /personal indexes/i],
    ['draft-open-drawing', /Openform type study/i, /type artboard/i, /tightly tracked display/i, /Pale ice or navy/i, /type studies/i],
    ['draft-pixel-passage', /interface-practice reading site/i, /searchable three-study work index/i, /bounded display/i, /Warm or deep olive stock/i, /interface-practice portfolios/i],
    ['draft-silicon-notes', /reading journal/i, /filterable reading rows/i, /small reading scale/i, /Near-white or graphite-green/i, /reading journals/i],
    ['draft-signal-school', /Signal School practice room/i, /console instrument/i, /regular tracked display/i, /Smoked-metal rectangular plates/i, /practice rooms/i],
    ['draft-prism-meadow', /optical-study collection/i, /six optical studies/i, /Fixed inherited Inter/i, /Near-white or forest-black/i, /optical-vector collections/i],
    ['draft-stamp-room', /Postmark Room paper-study archive/i, /six-stamp collection/i, /Georgia italic/i, /Warm paper or charcoal/i, /paper-study archives/i],
    ['draft-contour-index', /Fieldline wayfinding studio/i, /contour landscape/i, /Independent Inter 400\/500\/600/i, /Warm-neutral or charcoal-green/i, /wayfinding portfolios/i],
    ['draft-method-shelf', /interface-craft workshop/i, /four-method index/i, /Independent Inter 400\/500\/600/i, /Flat opaque study sheets/i, /interface-craft lessons/i],
    ['draft-folio-sheets', /flat portfolio of three/i, /three full-width study sheets/i, /Fixed independent Inter/i, /Warm white or charcoal paper/i, /portfolio studies/i],
  ] as const;
  const descriptions = [botanics.description, ceramics.description];
  for (const [id, description, composition, typography, materials, useCases] of expected) {
    const theme = merged.find(candidate => candidate.id === id)!;
    assert.match(theme.description, description, id);
    assert.match(theme.design.composition.join(' '), composition, id);
    assert.match(theme.design.materials.join(' '), materials, id);
    if (typography) assert.match(theme.design.typography.join(' '), typography, id);
    if (useCases) assert.match(theme.design.useCases.join(' '), useCases, id);
    assert.ok(theme.design.summary.trim(), id);
    descriptions.push(theme.description);
  }
  assert.equal(new Set(descriptions).size, 38);
  for (const theme of [botanics, ceramics, incomplete, ...expected.map(([id]) => merged.find(item => item.id === id)!)]) {
    assert.equal(theme.implementation.status, 'pending', theme.id);
    assert.equal(theme.implementation.revision, undefined, theme.id);
    assert.equal(theme.implementation.adapterAvailable, false, theme.id);
    assert.equal(theme.implementation.rendered, false, theme.id);
  }
  assert.match(botanics.description, /botanical packaging portfolio study/i);
  assert.match(botanics.description, /square package stage/);
  assert.match(botanics.design.summary, /warm paper.*olive ink.*fine rules/i);
  assert.match(botanics.design.typography.join(' '), /Inter for the reading interface.*restrained Georgia only in authored package art/i);

  assert.match(ceramics.description, /fictional ceramics studio portfolio/i);
  assert.match(ceramics.design.summary, /Georgia headings and numbered captions/);
  assert.match(ceramics.design.materials[0], /warm studio paper.*quiet ink.*fine rules/i);
  assert.notEqual(botanics.description, ceramics.description);

  assert.match(incomplete.description, /not yet published/i);
  assert.match(incomplete.design.summary, /not yet published/i);
  assert.doesNotMatch(incomplete.description, /complete react page|runnable previews/i);
  assert.equal(merged.length, 452);
  assert.equal(merged.filter(theme => /complete react page, matching component materials and runnable previews\.?$/i.test(theme.description)).length, 0);
  assert.equal(merged.filter(theme => theme.implementation.status === 'pending').length, 451);
});

test('generated membership cannot omit a palette, duplicate an identity or change its classification', () => {
  const missing = index();
  missing.entries = missing.entries.filter(entry => entry.id !== 'template-html-ppt-aurora');
  assert.throws(() => mergeGeneratedThemes(retained, missing), /every original identity/);
  const duplicate = index();
  duplicate.entries[1] = duplicate.entries[0];
  assert.throws(() => mergeGeneratedThemes(retained, duplicate), /every original identity/);
  const reclassified = index();
  reclassified.entries.find(entry => entry.id === 'kami')!.classification = 'website';
  assert.throws(() => mergeGeneratedThemes(retained, reclassified), /classification changed/);
});

test('mixed-revision previews, adapters and captures reject activation', () => {
  const generated = index();
  const entry = original(generated, 'kami');
  const valid = entry.previewUrl;
  entry.previewUrl = `/theme-assets/kami/${'c'.repeat(64)}/source/index.html`;
  assert.throws(() => mergeGeneratedThemes(retained, generated), /Mixed source revisions/);
  entry.previewUrl = valid;
  entry.siteTheme!.revision = 'c'.repeat(64);
  assert.throws(() => mergeGeneratedThemes(retained, generated), /site-theme revision/);
  entry.siteTheme!.revision = revision;
  entry.screenshots = [{ sourceRevision: 'c'.repeat(64), view: 'standalone', mode: 'light', viewport: { width: 1440, height: 900, deviceScaleFactor: 1 }, url: `/theme-assets/kami/${revision}/screenshots/${'d'.repeat(64)}.webp`, sha256: 'd'.repeat(64), bytes: 100 }];
  assert.throws(() => mergeGeneratedThemes(retained, generated), /stale screenshots/);
});

test('strict merges reject stale captures while runtime keeps the sibling and only supported reviews', () => {
  const generated = index();
  const entry = original(generated, 'kami');
  const sibling = original(generated, 'ant');
  for (const theme of [entry, sibling]) {
    theme.status = 'verified';
    theme.verification.standalone = theme.verification.artulo = 'passed';
    theme.screenshots = (['standalone', 'artulo'] as const).map((view, i) => {
      const sha256 = String(i + 1).repeat(64);
      return { view, sourceRevision: revision, mode: 'light', viewport: { width: 390, height: 844, deviceScaleFactor: 2 },
        url: `/theme-assets/${theme.id}/${revision}/screenshots/${sha256}.png`, sha256, bytes: 100 };
    });
  }
  const expected = mergeGeneratedThemes(retained, generated).find(theme => theme.id === sibling.id)!;
  const capture = entry.screenshots[0];
  for (const change of [{ sourceRevision: 'c'.repeat(64) }, { url: '/social.png' }, { bytes: 0 }]) {
    entry.screenshots[0] = { ...capture, ...change };
    assert.throws(() => mergeGeneratedThemes(retained, generated), /Invalid or stale screenshots/);
    const runtime = mergeGeneratedThemes(retained, generated, 'runtime');
    assert.deepEqual(runtime.find(theme => theme.id === sibling.id), expected);
    const result = runtime.find(theme => theme.id === entry.id)!.implementation;
    assert.deepEqual(result.screenshots.map(shot => shot.view), ['artulo']);
    assert.deepEqual(result.reviews, { standalone: 'unreviewed', artulo: 'passed', humanApproved: false });
    assert.equal(result.rendered, false);
    assert.equal(result.status, 'implemented');
  }
  entry.previewUrl = '/wrong-revision/index.html';
  assert.throws(() => mergeGeneratedThemes(retained, generated, 'runtime'), /Mixed source revisions/);
});

test('verified status requires both rendered views and records their real viewport without claiming human approval', () => {
  const generated = index();
  const entry = original(generated, 'kami');
  entry.status = 'verified';
  assert.throws(() => mergeGeneratedThemes(retained, generated), /Missing rendered evidence/);
  entry.verification.standalone = 'passed';
  entry.verification.artulo = 'passed';
  entry.screenshots = (['standalone', 'artulo'] as const).map((view, index) => ({ sourceRevision: revision, view, mode: 'light', viewport: { width: 390, height: 844, deviceScaleFactor: 2 }, url: `/theme-assets/kami/${revision}/screenshots/${String(index + 1).repeat(64)}.webp`, sha256: String(index + 1).repeat(64), bytes: 100 }));
  const theme = mergeGeneratedThemes(retained, generated).find(theme => theme.id === 'kami')!;
  assert.equal(theme.implementation.rendered, true);
  assert.equal(theme.implementation.screenshots.length, 2);
  assert.match(theme.implementation.screenshots[0].caption, /390 × 844 CSS pixels, device pixel ratio 2/);
  assert.equal(entry.verification.humanApproved, false);
});

test('a captured image remains separate from a passed review and must use its digest-addressed revision path', () => {
  const generated = index();
  const entry = original(generated, 'kami');
  const digest = 'd'.repeat(64);
  entry.screenshots = [{ sourceRevision: revision, view: 'artulo', mode: 'dark', viewport: { width: 1440, height: 1000, deviceScaleFactor: 1 }, url: `/theme-assets/kami/${revision}/screenshots/${digest}.png`, sha256: digest, bytes: 4321 }];
  const theme = mergeGeneratedThemes(retained, generated).find(theme => theme.id === 'kami')!;
  assert.equal(theme.implementation.rendered, false);
  assert.deepEqual(theme.implementation.reviews, { standalone: 'unreviewed', artulo: 'unreviewed', humanApproved: false });
  assert.equal(theme.implementation.screenshots[0].view, 'artulo');
  assert.equal(theme.implementation.screenshots[0].mode, 'dark');
  assert.equal(theme.implementation.screenshots[0].sourceRevision, revision);
  assert.equal(theme.implementation.screenshots[0].bytes, 4321);
  assert.equal(theme.implementation.screenshots[0].sha256, digest);
  entry.screenshots[0].sha256 = 'e'.repeat(64);
  assert.throws(() => mergeGeneratedThemes(retained, generated), /Invalid or stale screenshots/);
});

test('revision asset paths reject traversal, encoded separators and query or fragment changes', () => {
  const prefix = `/theme-assets/kami/${revision}/source/`;
  assert.equal(isRevisionAsset(prefix + 'styles.css', 'kami', revision), true);
  for (const path of ['../styles.css', '%2e%2e/styles.css', 'styles.css?version=2', 'styles.css#fragment', 'sub\\styles.css']) assert.equal(isRevisionAsset(prefix + path, 'kami', revision), false, path);
});
