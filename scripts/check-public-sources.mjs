import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { THEME_PAGE_SIZE, themeDetailHref, themeListingHref } from '../src/catalog/model.ts';
import { assertRouteMetadata, canonicalOrigin, detailMetadataTitle, reviewOrigin } from './check-metadata.mjs';
import { assertCatalogIdentity } from './native-catalog-guard.mjs';
import { elements, renderedMarkup, visibleText, requireNextProduction, verifyPublicSite } from './overhaul-public-contracts.mjs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const template = { kind: 'design-templates', id: 'html-ppt', entrypoint: 'SKILL.md', previewPath: 'docs/readme/_theme-cell.html' };
// Editorial Serif shares the package but is outside the original ten alias contracts.
const aliases = new Map(['aurora', 'blueprint', 'catppuccin-mocha', 'midcentury', 'rose-pine', 'soft-pastel', 'solarized-light', 'terminal-green', 'vaporwave']
  .map(name => ['template-html-ppt-' + name, template]));
aliases.set('plugin-examples-html-ppt-hermes-cyber-terminal', {
  kind: 'plugins', id: 'examples-html-ppt-hermes-cyber-terminal', entrypoint: 'open-design.json', previewPath: 'example.html',
});

export function checkAlias(id, palette, descriptor, resources) {
  const source = aliases.get(id);
  const uri = `design://artulo/${source.kind}/${source.id}`;
  assert.equal(palette.sourceUri, uri, `${id} retained source URI`);
  assert.equal(descriptor.inherited.sourceUri, uri, `${id} generated source URI`);
  const rows = resources.filter(row => row.kind === source.kind && row.id === source.id);
  assert.equal(rows.length, 1, `${id} retained package membership`);
  assert.equal(rows[0].entrypoint, source.entrypoint, `${id} retained entrypoint`);
  assert.deepEqual(rows[0].preview, { type: 'html', path: source.previewPath }, `${id} retained preview`);
}

export function websiteSourceConfig({ origin = reviewOrigin, localMcp = false, routes } = {}) {
  assert.ok(origin === 'http://127.0.0.1:5512', 'Run the public source gate against the local production server.');
  if (localMcp) {
    const { rewrites } = routes ?? read('.next/routes-manifest.json');
    const resources = Object.values(rewrites).flat().filter(row => row.source === '/api/resources/:path*');
    assert.ok(resources.length === 1 && /^http:\/\/(?:127\.0\.0\.1|\[::1\]):\d+\/api\/resources\/:path\*$/.test(resources[0].destination),
      'Explicit MCP checks require a built loopback /api/resources rewrite.');
  }
  const generated = read('public/theme-assets/index.json');
  const palettes = read('src/catalog-themes.json');
  const { entries: resources } = read('src/resource-catalog.json');
  assertCatalogIdentity({ generated, palettes, entries: resources, families: read('src/design-families.json') });
  assert.match(generated.revision, /^[a-f0-9]{64}$/);
  assert.deepEqual(read(`public/theme-assets/catalog/${generated.revision}.json`), generated, 'Website catalog and immutable snapshot differ.');
  const entries = generated.entries.map(row => {
    const { id, revision } = row;
    assert.match(id, /^[a-z0-9][a-z0-9_-]{0,80}$/);
    assert.match(revision, /^[a-f\d]{64}$/);
    const base = `/theme-assets/${id}/${revision}`;
    assert.deepEqual(read(`public/theme-assets/${id}/manifest.json`), row, `${id} current descriptor differs.`);
    assert.equal(row.manifestUrl, `${base}/manifest.json`);
    const bytes = readFileSync(`public${base}/manifest.json`);
    const manifest = JSON.parse(bytes);
    assert.equal(manifest.id, id);
    assert.equal(manifest.revision, revision);
    for (const key of ['title', 'concept', 'design', 'provenance']) assert.deepEqual(manifest[key], row[key], `${id} generated ${key} differs from revision manifest.`);
    assert.equal(row.previewUrl, `${base}/source/${manifest.entrypoint}`);
    assert.equal(row.downloadUrl, `${base}/source.tar.gz`);
    const entry = { id };
    if (aliases.has(id)) {
      checkAlias(id, palettes[id], row, resources);
      if (localMcp) entry.expectedSource = aliases.get(id);
    }
    entry.expectedVersionedSource = { id, revision, manifestBytes: bytes.length, manifestSha256: createHash('sha256').update(bytes).digest('hex') };
    entry.expectedDetail = { title: row.title, concept: row.concept, design: row.design, verification: row.verification,
      screenshots: row.screenshots, documentation: manifest.documentation, files: manifest.files };
    return entry;
  });
  assert.equal(entries.filter(entry => aliases.has(entry.id)).length, 10, 'Missing retained source aliases.');
  return { origin, canonicalOrigin, entries, expectedCount: 452, concurrency: 1, catalogRevision: generated.revision,
    publicIndexSha256: createHash('sha256').update(readFileSync('public/theme-assets/index.json')).digest('hex'),
    selectedThemeSamples: ['artistic', 'brutalism', 'cosmic', 'dithered', 'doodle', 'kami', 'template-html-ppt-editorial-serif'],
    maximumListingPages: 25, maximumListingEntries: 24 };
}

export function inspectDetailDelivery(html, entry) {
  const { id, expectedDetail: detail, expectedVersionedSource: { revision } } = entry;
  const main = renderedMarkup(html).match(/<main\b[^>]*>([^]*?)<\/main\s*>/i)?.[1] || '';
  const text = visibleText(main);
  const { typography, palette } = detail.design;
  const labels = { display: 'Display', body: 'Body', mono: 'Code and data', index: 'Index', selection: 'Selection', measures: 'Measurements' };
  assert.ok(typography?.display && typography.body, `${id}: missing display or body typography.`);
  const typeNotes = Object.entries(typography).map(([role, font]) => {
    assert.ok(Object.hasOwn(labels, role) && typeof font === 'string' && font.trim(), `${id}: invalid typography role: ${role}`);
    return `${labels[role]}: ${font}`;
  });
  assert.ok(palette && typeof palette === 'object' && !Array.isArray(palette), `${id}: expected named palette colors.`);
  for (const value of [detail.title, detail.concept.name, detail.concept.audience, detail.concept.purpose,
    detail.concept.primaryAction, detail.design.summary, ...detail.design.composition, ...typeNotes,
    ...detail.design.materials, ...detail.design.useCases, ...Object.entries(palette).flat()]) {
    assert.ok(typeof value === 'string' && value.trim() && text.includes(value.replace(/\s+/g, ' ').trim()), `${id}: missing useful detail content: ${String(value).slice(0, 100)}`);
  }
  assert.ok(text.includes(`design://websites/${id}/${revision}`), `${id}: agent prompt lacks exact revisioned source URI.`);
  const prefix = `/theme-assets/${id}/${revision}/`;
  const links = elements(main, 'a').map(a => a.href);
  for (const path of [detail.documentation.setup, detail.documentation.design]) {
    assert.ok(links.includes(prefix + 'source/' + path), `${id}: missing ordinary documentation link: ${path}`);
    assert.equal(detail.files.filter(file => file.path === path).length, 1, `${id}: documentation is not uniquely indexed.`);
  }
  const images = elements(main, 'img');
  for (const shot of detail.screenshots) {
    assert.equal(shot.sourceRevision, revision, `${id}: stale screenshot source revision.`);
    assert.ok(['standalone', 'artulo'].includes(shot.view) && ['light', 'dark'].includes(shot.mode), `${id}: invalid screenshot view or mode.`);
    assert.ok(shot.url.startsWith(prefix + 'screenshots/'), `${id}: screenshot is outside selected revision.`);
    const image = images.find(image => image.src === shot.url);
    assert.ok(image, `${id}: indexed screenshot missing from actual HTML.`);
    const subject = shot.view === 'standalone' ? detail.concept.name : 'Artulo';
    assert.ok(image.alt?.includes(subject) && image.alt.includes(shot.mode), `${id}: screenshot alt confuses subject or mode.`);
    const figure = [...main.matchAll(/<figure\b[^>]*>([^]*?)<\/figure\s*>/gi)].find(match => elements(match[1], 'img').some(image => image.src === shot.url));
    const caption = visibleText(figure?.[1].match(/<figcaption\b[^>]*>([^]*?)<\/figcaption\s*>/i)?.[1] || '');
    assert.ok(caption.includes(subject) && caption.includes(`${shot.viewport.width} × ${shot.viewport.height} CSS pixels`)
      && caption.includes(`device pixel ratio ${shot.viewport.deviceScaleFactor}`), `${id}: screenshot caption lacks subject or capture viewport.`);
    assert.ok(caption.includes(detail.verification[shot.view] === 'passed' ? 'Internal review recorded' : 'Internal review pending'), `${id}: screenshot caption misstates review status.`);
    assert.ok(caption.includes('Human visual approval is not recorded'), `${id}: screenshot caption lacks approval boundary.`);
  }
  for (const view of ['standalone', 'artulo']) {
    const shots = detail.screenshots.filter(shot => shot.view === view);
    assert.ok(detail.verification[view] !== 'passed' || shots.length, `${id}: passed ${view} review without captures.`);
    if (!shots.length) assert.ok(text.includes(view === 'standalone'
      ? 'A screenshot of this entry’s original website has not been published yet.'
      : 'A screenshot of this entry applied to Artulo has not been published yet.'), `${id}: missing ${view} screenshot disclosure.`);
  }
  assert.equal(detail.verification.humanApproved, false, `${id}: unsupported human approval claim.`);
  for (const image of images) {
    if (image.src?.startsWith('/themes/') || image.src?.startsWith('/theme-assets/')) {
      assert.ok(detail.screenshots.some(shot => shot.url === image.src), `${id}: unindexed or retained image presented as current capture.`);
    }
  }
  return { id, status: 'passed', revision, screenshots: detail.screenshots.length, sourceUri: `design://websites/${id}/${revision}` };
}

async function publicBytes(url, maximumBytes, timeoutMs) {
  const response = await fetch(url, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) });
  assert.equal(response.status, 200, `HTTP ${response.status} at ${url}`);
  const chunks = []; let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    assert.ok(size <= maximumBytes, `Response byte bound exceeded at ${url}`);
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  assert.ok(bytes.length > 0 && bytes.length <= maximumBytes, `Response byte bound exceeded at ${url}`);
  return bytes;
}

export async function verifyDetailDelivery(config, inspections, checkpoint = () => {}) {
  const rows = [];
  for (const entry of config.entries) {
    try {
      assert.ok(inspections.has(entry.id), `${entry.id}: missing detailed public inspection.`);
      const result = inspections.get(entry.id);
      const prefix = `/theme-assets/${entry.id}/${entry.expectedVersionedSource.revision}/`;
      const assets = Object.values(entry.expectedDetail.documentation).map(path => {
        const file = entry.expectedDetail.files.find(file => file.path === path);
        assert.ok(file, `${entry.id}: unindexed documentation ${path}`);
        return { ...file, url: prefix + 'source/' + path };
      });
      assets.push(...entry.expectedDetail.screenshots);
      for (const asset of assets) {
        const bytes = await publicBytes(config.origin + asset.url, 10000000, config.timeoutMs || 15000);
        assert.equal(bytes.length, asset.bytes, `${entry.id}: public asset length differs: ${asset.url}`);
        assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256, `${entry.id}: public asset digest differs: ${asset.url}`);
      }
      rows.push({ ...result, documentationAndImagesChecked: assets.length });
    } catch (error) { rows.push({ id: entry.id, status: 'failed', reason: error.message }); }
    checkpoint(rows);
  }
  return rows;
}

export async function assertPublicIndexPin(config) {
  const bytes = await publicBytes(`${config.origin}/theme-assets/index.json`, 12000000, config.timeoutMs || 15000);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), config.publicIndexSha256, 'Served public index differs from frozen local bytes.');
  assert.equal(JSON.parse(bytes).revision, config.catalogRevision, 'Served public catalog revision changed.');
}

export async function assertCanonicalSitemap(config) {
  const bytes = await publicBytes(`${config.origin}/sitemap.xml`, 2000000, config.timeoutMs || 15000);
  const locations = [...bytes.toString('utf8').matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)].map(match => match[1].replace(/&amp;/g, '&'));
  const expected = config.entries.map(entry => `${config.canonicalOrigin}/themes/${entry.id}`).sort();
  const details = locations.filter(value => new URL(value).pathname.match(/^\/themes\/[^/]+\/?$/));
  assert.deepEqual(details.sort(), expected, 'Sitemap detail URLs must preserve every canonical identity exactly once.');
  assert.ok(locations.every(value => { const url = new URL(value); return url.origin === config.canonicalOrigin && !url.searchParams.has('theme') && !url.searchParams.has('mode'); }), 'Sitemap includes wrong origin or appearance-only URLs.');
}

export function checkSourceCoverage(receipt, localMcp) {
  assert.equal(receipt.failures.length, 0, 'Public source checks failed. See .work/ci/public-contracts.json.');
  const ids = [...receipt.expectedIds].sort();
  const passed = rows => rows.filter(row => row.status === 'passed').map(row => row.id).sort();
  assert.deepEqual(receipt.reachableIds, ids, 'Listing reachability differs from the catalog.');
  assert.deepEqual(receipt.sitemapIds, ids, 'Sitemap membership differs from the catalog.');
  assert.deepEqual(passed(receipt.versionedSources), ids, 'Missing or duplicate versioned source results.');
  if (receipt.detailDelivery) assert.deepEqual(passed(receipt.detailDelivery), ids, 'Missing or failed detailed public delivery results.');
  assert.deepEqual(passed(receipt.resourceSources), localMcp ? [...aliases.keys()].sort() : [], 'Unexpected retained source coverage.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  assert.ok(!args.length || args.length === 1 && args[0] === '--with-local-mcp', 'Expected only the optional --with-local-mcp flag.');
  const localMcp = args.length === 1;
  const config = websiteSourceConfig({ localMcp });
  const metadataByPath = new Map();
  const titleCounts = new Map();
  for (const entry of config.entries) titleCounts.set(entry.expectedDetail.title, (titleCounts.get(entry.expectedDetail.title) || 0) + 1);
  const pageCount = Math.max(1, Math.ceil(config.expectedCount / THEME_PAGE_SIZE));
  const listingDescription = `Explore ${config.expectedCount} theme identities with design notes, source information and available website previews.`;
  for (let page = 1; page <= pageCount; page++) {
    const path = themeListingHref({ page });
    const first = (page - 1) * THEME_PAGE_SIZE + 1;
    const last = Math.min(config.expectedCount, page * THEME_PAGE_SIZE);
    metadataByPath.set(path, {
      expectedTitle: page > 1 ? `Website themes — page ${page}` : 'Website themes',
      description: listingDescription,
      expectedImage: '/brand/artulo-social.png',
      expectedThemeCount: last - first + 1,
      expectedPaginationLinks: [
        ...(page > 1 ? [themeListingHref({ page: page - 1 })] : []),
        ...(page < pageCount ? [themeListingHref({ page: page + 1 })] : []),
      ],
    });
  }
  for (const entry of config.entries) {
    const detail = entry.expectedDetail;
    const screenshot = detail.screenshots.find(shot => shot.view === 'standalone') ?? detail.screenshots[0];
    metadataByPath.set(themeDetailHref(entry.id), {
      expectedTitle: detailMetadataTitle(detail.title, detail.concept, titleCounts.get(detail.title) > 1),
      description: detail.design.summary,
      expectedImage: screenshot ? screenshot.url : '/brand/artulo-social.png',
    });
  }
  const entriesByPath = new Map(config.entries.map(entry => [themeDetailHref(entry.id), entry]));
  const detailInspections = new Map();
  config.onPage = (path, html, canonical, selectedTheme) => {
    if (selectedTheme) return;
    const expectation = metadataByPath.get(path);
    if (expectation) assertRouteMetadata(html, path, canonical, { origin: config.origin, canonicalOrigin: config.canonicalOrigin, ...expectation });
    const entry = entriesByPath.get(path);
    if (entry) detailInspections.set(entry.id, inspectDetailDelivery(html, entry));
  };
  const { buildId } = await requireNextProduction({ origin: config.origin });
  await assertPublicIndexPin(config);
  const receipt = await verifyPublicSite(config);
  receipt.buildId = buildId;
  receipt.catalogRevision = config.catalogRevision;
  receipt.publicIndexSha256 = config.publicIndexSha256;
  receipt.execution = { concurrency: 1, resumeSupported: false, checkpoint: 'Detailed per-ID results saved after each entry; rerun the full gate after interruption.' };
  receipt.retainedAliases = { definitions: Object.fromEntries(aliases), liveChecks: localMcp ? 'loopback MCP' : 'unverified' };
  const output = '.work/ci/public-contracts.json';
  mkdirSync(dirname(output), { recursive: true });
  const save = () => writeFileSync(output, JSON.stringify(receipt, null, 2) + '\n');
  receipt.detailDelivery = [];
  receipt.detailDelivery = await verifyDetailDelivery(config, detailInspections, rows => { receipt.detailDelivery = rows; save(); });
  for (const row of receipt.detailDelivery) if (row.status !== 'passed') receipt.failures.push({ id: row.id, reason: row.reason });
  receipt.unavailableMcp = localMcp ? 'Not tested: explicit retained MCP reads enabled.'
    : 'All generated-source checks use public endpoints without MCP resource calls. Actual MCP outage must be established by MAIN; this does not prove outage independence.';
  try { await assertPublicIndexPin(config); }
  catch (error) { receipt.failures.push({ reason: error.message }); }
  try { await assertCanonicalSitemap(config); }
  catch (error) { receipt.failures.push({ path: '/sitemap.xml', reason: error.message }); }
  try { await requireNextProduction({ origin: config.origin, expectedBuildId: buildId }); }
  catch (error) { receipt.failures.push({ reason: error.message }); }
  if (!receipt.failures.length) {
    try { checkSourceCoverage(receipt, localMcp); }
    catch (error) { receipt.failures.push({ reason: error.message }); }
  }
  save();
  console.log(JSON.stringify({ buildId, coverage: receipt.coverage, failures: receipt.failures.length, retainedLiveChecks: receipt.retainedAliases.liveChecks }));
  if (receipt.failures.length) process.exitCode = 1;
}
