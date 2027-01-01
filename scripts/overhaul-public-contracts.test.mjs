import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import test from 'node:test';
import * as publicContracts from './overhaul-public-contracts.mjs';
import { checkAlias, checkSourceCoverage, websiteSourceConfig, inspectDetailDelivery, verifyDetailDelivery, assertPublicIndexPin, assertCanonicalSitemap } from './check-public-sources.mjs';
import { canonicalFor, inspectPublicHtml, inspectRegistrySource, ordinarySourceLink, registrySourceLink, verifyPublicSite } from './overhaul-public-contracts.mjs';

const page = (canonical, content, head = '') => `<!doctype html><html><head><link href="${canonical}" rel="canonical">${head}</head><body><main><h1>A useful design direction</h1><p>${'Composition, purpose, type and adaptation guidance. '.repeat(5)}</p>${content}</main></body></html>`;

function deliveryFixture() {
  const revision = 'a'.repeat(64), prefix = `/theme-assets/example/${revision}/`;
  const doc = Buffer.from('Original source setup and adaptation notes.');
  const digest = createHash('sha256').update(doc).digest('hex');
  const entry = { id: 'example', expectedVersionedSource: { revision }, expectedDetail: {
    title: 'Theme identity', concept: { name: 'Original concept', audience: 'Readers', purpose: 'Compare editions', primaryAction: 'Choose an edition' },
    design: {
      summary: 'Two facing pages', composition: ['A narrow index beside the reading page'],
      typography: { display: 'Example Sans', body: 'Example Sans', mono: 'Example Mono' },
      materials: [], palette: { paper: '#fafafa', ink: '#161616' }, useCases: ['Publications'],
    },
    verification: { standalone: 'unreviewed', eidova: 'unreviewed', humanApproved: false }, screenshots: [],
    documentation: { setup: 'README.md', design: 'DESIGN.md' }, files: ['README.md', 'DESIGN.md'].map(path => ({ path, bytes: doc.length, sha256: digest })),
  } };
  const content = ['Theme identity', 'Original concept', 'Readers', 'Compare editions', 'Choose an edition', 'Two facing pages',
    'A narrow index beside the reading page', 'Display: Example Sans', 'Body: Example Sans', 'Code and data: Example Mono',
    'paper #fafafa', 'ink #161616', 'Publications', `design://websites/example/${revision}`,
    'A screenshot of this entry’s original website has not been published yet.',
    'A screenshot of this entry applied to Artulo has not been published yet.',
    ...['README.md', 'DESIGN.md'].map(path => `<a href="${prefix}source/${path}">${path}</a>`)].join(' ');
  return { entry, doc, html: page('https://artulo.129.225.71.234.sslip.io/themes/example', content) };
}

test('delivery gate rejects missing actual content, obsolete prompts and dishonest image review claims', () => {
  const { entry, html } = deliveryFixture();
  assert.equal(inspectDetailDelivery(html, entry).status, 'passed');
  assert.throws(() => inspectDetailDelivery(html.replace('Compare editions', ''), entry), /useful detail content/);
  assert.throws(() => inspectDetailDelivery(html.replace(`design://websites/example/${'a'.repeat(64)}`, 'design://websites/example'), entry), /revisioned source URI/);
  assert.throws(() => inspectDetailDelivery(html.replace('</main>', '<img src="/themes/example.webp" alt="current website"></main>'), entry), /unindexed or retained image/);
  entry.expectedDetail.verification.eidova = 'passed';
  assert.throws(() => inspectDetailDelivery(html, entry), /without captures/);
});

test('delivery gate checks each named font role and both parts of every palette entry', () => {
  const { entry, html } = deliveryFixture();
  for (const text of ['Display: Example Sans', 'Body: Example Sans', 'Code and data: Example Mono', 'paper', '#161616']) {
    assert.throws(() => inspectDetailDelivery(html.replace(text, ''), entry), /missing useful detail content/, text);
  }
  delete entry.expectedDetail.design.typography.body;
  assert.throws(() => inspectDetailDelivery(html, entry), /missing display or body typography/);
});

test('delivery gate binds screenshot subject, caption and review to each view', () => {
  const { entry, html } = deliveryFixture();
  const shot = { view: 'standalone', mode: 'dark', sourceRevision: entry.expectedVersionedSource.revision,
    url: `/theme-assets/example/${entry.expectedVersionedSource.revision}/screenshots/${'d'.repeat(64)}.webp`,
    viewport: { width: 390, height: 844, deviceScaleFactor: 2 } };
  entry.expectedDetail.screenshots.push(shot);
  const figure = `<figure><img src="${shot.url}" alt="Original concept standalone website in dark mode"><figcaption>Original concept standalone website, 390 × 844 CSS pixels, device pixel ratio 2. Internal review pending for this revision. Human visual approval is not recorded.</figcaption></figure>`;
  const captured = html.replace('</main>', figure + '</main>');
  assert.equal(inspectDetailDelivery(captured, entry).screenshots, 1);
  assert.throws(() => inspectDetailDelivery(captured.replace('Internal review pending', 'Internal review recorded'), entry), /misstates review/);
  assert.throws(() => inspectDetailDelivery(captured.replace('Original concept standalone website in dark mode', 'Retained theme image'), entry), /alt confuses/);
});

test('delivery gate serially checks exact docs and preserves per-ID failure checkpoints without MCP calls', async t => {
  const { entry, doc, html } = deliveryFixture();
  const inspections = new Map([[entry.id, inspectDetailDelivery(html, entry)]]);
  let active = 0, maximum = 0;
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input); active++; maximum = Math.max(maximum, active);
    try {
      assert.ok(!url.pathname.startsWith('/api/'));
      assert.ok(!url.pathname.startsWith('/themes/'), 'The public page inspection must be reused.');
      return new Response(doc);
    } finally { active--; }
  });
  const checkpoints = [];
  const config = { origin: 'http://127.0.0.1:5512', entries: [entry] };
  const rows = await verifyDetailDelivery(config, inspections, rows => checkpoints.push(structuredClone(rows)));
  assert.equal(rows[0].status, 'passed');
  assert.equal(rows[0].documentationAndImagesChecked, 2);
  assert.equal(maximum, 1);
  assert.equal(checkpoints.length, 1);
  entry.expectedDetail.files[0].sha256 = '0'.repeat(64);
  const missing = await verifyDetailDelivery(config, new Map());
  assert.match(missing[0].reason, /missing detailed public inspection/);
  const failures = await verifyDetailDelivery(config, inspections);
  assert.equal(failures[0].id, 'example');
  assert.match(failures[0].reason, /digest differs/);
});

test('delivery gate rejects changed served index and duplicate or foreign canonical sitemap identities', async t => {
  const bytes = Buffer.from(JSON.stringify({ revision: 'a'.repeat(64) }));
  const config = { origin: 'http://127.0.0.1:5512', canonicalOrigin: 'https://artulo.129.225.71.234.sslip.io', entries: [{ id: 'example' }], catalogRevision: 'a'.repeat(64), publicIndexSha256: createHash('sha256').update(bytes).digest('hex') };
  let xml = '<loc>https://artulo.129.225.71.234.sslip.io/themes/example</loc>';
  t.mock.method(globalThis, 'fetch', async input => new Response(new URL(input).pathname === '/sitemap.xml' ? xml : bytes));
  await assertPublicIndexPin(config);
  await assertCanonicalSitemap(config);
  await assert.rejects(assertPublicIndexPin({ ...config, catalogRevision: 'b'.repeat(64) }), /revision changed/);
  xml += xml;
  await assert.rejects(assertCanonicalSitemap(config), /exactly once/);
  xml = '<loc>https://other.test/themes/example</loc>';
  await assert.rejects(assertCanonicalSitemap(config), /exactly once/);
});

test('website CI verifies all 452 local releases without requesting MCP resources or following sitemap redirects', async t => {
  const origin = 'http://127.0.0.1:5512';
  const config = websiteSourceConfig({ origin });
  const { entries, canonicalOrigin } = config;
  assert.equal(entries.length, 452);
  assert.ok(entries.every(entry => entry.expectedVersionedSource.id === entry.id && !entry.expectedSource));
  const byId = new Map(entries.map(entry => [entry.id, entry.expectedVersionedSource]));
  let redirected = false;
  const unexpected = [];
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    assert.equal(url.origin, origin);
    assert.equal(options.redirect, 'manual');
    const path = url.pathname;
    if (path === '/sitemap.xml') {
      if (redirected) return new Response(null, { status: 302, headers: { location: 'https://other.test/' } });
      return new Response(entries.map(({ id }) => `<loc>${canonicalOrigin}/themes/${id}</loc>`).join(''));
    }
    if (path.startsWith('/theme-assets/')) return new Response(await readFile('public' + path));
    const html = (key, links) => new Response(page(canonicalOrigin + key, links), { headers: { 'content-type': 'text/html' } });
    if (path === '/themes') {
      const number = Number(url.searchParams.get('page') || 1);
      const cards = entries.slice((number - 1) * 24, number * 24).map(({ id }) => `<a href="/themes/${id}">${id}</a>`);
      if (number * 24 < entries.length) cards.push(`<a href="/themes?page=${number + 1}">Next</a>`);
      return html(path + url.search, cards.join(''));
    }
    if (path.startsWith('/themes/')) {
      const { id, revision } = byId.get(path.slice('/themes/'.length));
      const base = `/theme-assets/${id}/${revision}`;
      const { entrypoint } = JSON.parse(await readFile(`public${base}/manifest.json`));
      const links = ['manifest.json', 'source/' + entrypoint, 'source.tar.gz'].map(key => `<a href="${base}/${key}">${key}</a>`);
      return html(path, links.join('') + `<a href="/registry/${id}/all.json">Registry</a>`);
    }
    if (path === '/' || path === '/docs') return html(path, '');
    unexpected.push(path);
    throw new Error(`Unexpected route ${path}`);
  });
  const receipt = await verifyPublicSite(config);
  assert.deepEqual(unexpected, []);
  assert.deepEqual(receipt.failures.slice(0, 2), []);
  checkSourceCoverage(receipt, false);
  assert.equal(receipt.versionedSources.length, 452);
  assert.equal(receipt.resourceSources.length, 0);
  assert.throws(() => checkSourceCoverage({ ...receipt, versionedSources: receipt.versionedSources.slice(1) }, false), /Missing or duplicate/);
  redirected = true;
  const result = await verifyPublicSite({ ...config, entries: entries.slice(0, 1), expectedCount: 1, selectedThemeSamples: [] });
  assert.ok(result.failures.some(failure => failure.path === '/sitemap.xml' && failure.reason.includes('302')));
});

test('website CI preserves the ten exact legacy definitions only for an explicitly selected loopback MCP build', () => {
  const origin = 'http://127.0.0.1:5512';
  const routes = destination => ({ rewrites: { afterFiles: [{ source: '/api/resources/:path*', destination }] } });
  const localMcp = true;
  assert.throws(() => websiteSourceConfig({ origin: 'https://example.test' }), /local production/);
  for (const destination of ['https://example.test/api/resources/:path*', 'http://127.0.0.1:9000/other/:path*']) {
    assert.throws(() => websiteSourceConfig({ origin, localMcp, routes: routes(destination) }), /loopback/);
  }
  const config = websiteSourceConfig({ origin, localMcp, routes: routes('http://127.0.0.1:9000/api/resources/:path*') });
  const mapped = config.entries.filter(entry => entry.expectedSource);
  assert.equal(mapped.length, 10);
  assert.ok(mapped.every(entry => entry.expectedVersionedSource.id === entry.id));
  assert.equal(mapped.filter(entry => entry.expectedSource.id === 'html-ppt').length, 9);
  assert.ok(!mapped.some(entry => entry.id === 'template-html-ppt-editorial-serif'));
  const id = 'plugin-examples-html-ppt-hermes-cyber-terminal';
  const source = mapped.find(entry => entry.id === id).expectedSource;
  assert.deepEqual(source, { kind: 'plugins', id: 'examples-html-ppt-hermes-cyber-terminal', entrypoint: 'open-design.json', previewPath: 'example.html' });
  const palette = { sourceUri: `design://eidova/${source.kind}/${source.id}` };
  const changed = { ...source, preview: { type: 'html', path: 'renamed.html' } };
  assert.throws(() => checkAlias(id, palette, { inherited: palette }, [changed]), /retained preview/);
  assert.throws(() => checkAlias(id, palette, { inherited: palette }, [{ ...changed, id: 'another' }]), /membership/);
});

async function buildFixture(t, { served = 'current-build', disk = 'current-build' } = {}) {
  const directory = await mkdtemp(join(tmpdir(), 'eidova-build-currency-'));
  const buildIdPath = join(directory, 'BUILD_ID');
  if (disk !== null) await writeFile(buildIdPath, disk + '\n', 'utf8');
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html');
    const frame = JSON.stringify([1, `0:${JSON.stringify({ b: served })}\n`]);
    response.end(`<html><title>Artulo</title><body>${served === null ? '' : `<script>self.__next_f.push(${frame})</script>`}</body></html>`);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
  });
  return { origin: `http://127.0.0.1:${server.address().port}`, mode: 'candidate', buildIdPath };
}

test('candidate production currency accepts the same served, disk and expected build', async t => {
  const config = await buildFixture(t);
  const identity = await publicContracts.requireNextProduction({ ...config, expectedBuildId: 'current-build' });
  assert.equal(identity.buildId, 'current-build');
  assert.equal(identity.diskBuildId, 'current-build');
});

test('candidate production currency rejects a stale served build even when its explicit pin matches', async t => {
  const config = await buildFixture(t, { served: 'stale-build', disk: 'new-build' });
  assert.ok((await (await fetch(config.origin)).text()).includes('stale-build'), 'The former HTML substring preflight would accept this stale response.');
  await assert.rejects(publicContracts.requireNextProduction({ ...config, expectedBuildId: 'stale-build' }),
    /served.*stale-build.*disk.*new-build/i);
});

test('candidate production currency also rejects a different explicit expected build', async t => {
  const config = await buildFixture(t);
  await assert.rejects(publicContracts.requireNextProduction({ ...config, expectedBuildId: 'pinned-build' }),
    /served.*current-build.*expected.*pinned-build/i);
});

test('candidate production currency rejects unavailable served or disk identity', async t => {
  for (const fixture of [{ served: null }, { disk: null }, { disk: '' }, { served: 'development', disk: 'development' }]) {
    const config = await buildFixture(t, fixture);
    await assert.rejects(publicContracts.requireNextProduction(config), /identity|production|BUILD_ID/i);
  }
});

test('candidate production currency recheck detects a rebuild after a passing preflight', async t => {
  const config = await buildFixture(t);
  await publicContracts.requireNextProduction(config);
  await writeFile(config.buildIdPath, 'rebuilt-during-measurement\n', 'utf8');
  await assert.rejects(publicContracts.requireNextProduction(config), /served.*current-build.*disk.*rebuilt-during-measurement/i);
});

test('candidate final recheck retains the initial build pin even if server and disk both change', async t => {
  const config = await buildFixture(t);
  const initial = await publicContracts.requireNextProduction(config);
  const changed = await buildFixture(t, { served: 'replacement-build', disk: 'replacement-build' });
  await assert.rejects(publicContracts.requireNextProduction({ ...changed, expectedBuildId: initial.buildId }),
    /served.*replacement-build.*expected.*current-build/i);
});

test('baseline currency skips production identity without requiring a build or listener', async () => {
  assert.equal(await publicContracts.requireNextProduction({ mode: 'baseline', origin: 'http://127.0.0.1:1', buildIdPath: 'missing/BUILD_ID' }), null);
});

test('candidate unavailable listener fails closed with the target origin in its diagnostic', async () => {
  await assert.rejects(publicContracts.requireNextProduction({ origin: 'http://127.0.0.1:1' }),
    /Production build identity unavailable from http:\/\/127\.0\.0\.1:1/);
});

test('browser lab invokes currency guard before launching candidate measurements', async t => {
  const config = await buildFixture(t, { served: 'xc76-deliberately-stale-served-build' });
  const scenariosPath = config.buildIdPath + '.scenarios.json';
  await writeFile(scenariosPath, JSON.stringify({ routes: ['/'], baselineInteractions: false,
    expectedCandidateIdentity: { buildId: 'xc76-deliberately-stale-served-build', indexRevision: 'fixture-index' } }), 'utf8');
  await assert.rejects(promisify(execFile)(process.execPath, [fileURLToPath(new URL('./overhaul-browser-lab.mjs', import.meta.url))], {
    timeout: 15000,
    env: { ...process.env, REVIEW_URL: config.origin, OVERHAUL_SCENARIOS: scenariosPath,
      OVERHAUL_EVIDENCE_DIR: config.buildIdPath + '.evidence' },
  }), error => {
    assert.match(error.stderr, /Production (?:build currency mismatch|build identity unavailable|disk build identity unavailable)/);
    assert.doesNotMatch(error.stderr, /browserType\.launch|Executable doesn't exist|JSON/);
    return true;
  });
});

test('stream payloads cannot make a client-only shell pass raw HTML checks', () => {
  const html = `<html><script>window.payload='<main><h1>Hidden server content</h1>${'x'.repeat(300)}</main><a href="/themes/fake">Fake</a><link rel="canonical" href="https://eidova.test/">'</script><div id="root"></div></html>`;
  const result = inspectPublicHtml(html, 'https://eidova.test/');
  assert.equal(result.mainTextCharacters, 0);
  assert.deepEqual(result.themeIdsLinked, []);
  assert.ok(result.failures.some(failure => failure.includes('Canonical mismatch')));
});

test('appearance canonicalization preserves meaningful pagination and query content', () => {
  assert.equal(canonicalFor('https://eidova.test/themes?page=2&theme=atlas&mode=dark#list').href, 'https://eidova.test/themes?page=2');
  const result = inspectPublicHtml(page('https://eidova.test/themes?page=2', '<a href="/themes/atlas?source=browse&amp;view=detail">Atlas</a>'), 'https://eidova.test/themes?page=2&theme=atlas');
  assert.deepEqual(result.failures, []);
  assert.deepEqual(result.themeIdsLinked, ['atlas']);
  assert.equal(result.links[0], 'https://eidova.test/themes/atlas?source=browse&view=detail');
});

test('selected asset checks include real external script tags and ignore embedded markup', () => {
  const html = page('https://eidova.test/', '', '<link rel="stylesheet" href="/theme-assets/atlas/r1/site.css"><script src="/theme-assets/other/r2/site.js"></script><script>const text=\'<script src="/theme-assets/fake/r3/site.js">\';</script>');
  const result = inspectPublicHtml(html, 'https://eidova.test/?theme=atlas', { selectedTheme: 'atlas' });
  assert.deepEqual(result.implementationIds, ['atlas', 'other']);
  assert.ok(result.failures.some(failure => failure.includes('unselected')));
});

test('all details can return 200 while missing ordinary reachability remains a failure', async t => {
  const expected = ['atlas', 'folio', 'missing-link'];
  const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    const origin = `http://127.0.0.1:${server.address().port}`;
    response.setHeader('content-type', 'text/html; charset=utf-8');
    if (url.pathname === '/sitemap.xml') {
      response.setHeader('content-type', 'application/xml');
      response.end(`<urlset>${expected.map(id => `<url><loc>${origin}/themes/${id}</loc></url>`).join('')}</urlset>`);
    } else if (url.pathname === '/themes') {
      const links = url.searchParams.has('page') ? '<a href="/themes/folio">Folio</a>' : '<a href="/themes/atlas">Atlas</a><a href="/themes?page=2">Next</a>';
      response.end(page(origin + url.pathname + url.search, links));
    } else if (url.pathname.startsWith('/themes/')) response.end(page(origin + url.pathname, `<a href="/theme-assets/${url.pathname.split('/')[2]}/${'1'.repeat(64)}/source/index.html">Open preview</a>`));
    else response.end(page(origin + url.pathname, ''));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const receipt = await verifyPublicSite({ origin: `http://127.0.0.1:${server.address().port}`, entries: expected, expectedCount: 3, selectedThemeSamples: [] });
  assert.equal(receipt.coverage.checkedDetails, 3);
  assert.equal(receipt.coverage.listingPages, 2);
  assert.equal(receipt.coverage.reachable, 2);
  assert.equal(receipt.coverage.rendered, 0);
  assert.deepEqual(receipt.failures, [{ id: 'missing-link', reason: 'Not reachable through ordinary paginated listing links.' }]);
});

test('registry source URLs require the same origin, exact theme ID and exact item path', () => {
  const origin = 'https://eidova.test';
  assert.deepEqual(registrySourceLink('/registry/linear-quality/button.json', 'linear-quality', origin),
    { url: origin + '/registry/linear-quality/button.json', id: 'linear-quality', item: 'button' });
  for (const link of [
    '/registry/cosmic/button.json', 'https://elsewhere.test/registry/linear-quality/button.json',
    '/docs?source=/registry/linear-quality/button.json', '/api/registry/linear-quality/button.json',
    '/registry/linear-quality/button.json?preview=1', '/registry/linear-quality/button.json#source',
    '/registry/linear-quality/nested/button.json', '/registry/linear-quality/%62utton.json',
    '/registry/linear-quality/../linear-quality/button.json', 'https://user@eidova.test/registry/linear-quality/button.json',
  ]) assert.equal(registrySourceLink(link, 'linear-quality', origin), null, link);
});

test('registry indexes, globals CSS and component files require relevant real contents', () => {
  const target = item => registrySourceLink(`/registry/linear-quality/${item}.json`, 'linear-quality', 'https://eidova.test');
  assert.equal(inspectRegistrySource({ name: 'linear-quality-all', type: 'registry:block', files: [], registryDependencies: ['https://source.test/registry/linear-quality/globals.json'] }, target('all')).kind, 'index');
  assert.equal(inspectRegistrySource({ name: 'globals', type: 'registry:style', files: [], meta: { globalsCss: ':root { --background: #fff; --foreground: #222; }' } }, target('globals')).kind, 'css');
  assert.equal(inspectRegistrySource({ name: 'button', type: 'registry:ui', files: [{ path: 'components/ui/button.tsx', content: 'export function Button() { return <button>Choose a direction</button>; }' }] }, target('button')).kind, 'component');
  for (const body of [null, {}, { name: 'wrong', type: 'registry:ui', files: [] }, { name: 'button', type: 'registry:ui', files: [{ path: 'button.tsx', content: '   ' }] },
    { name: 'button', type: 'registry:ui', files: [{ path: '../button.tsx', content: 'export const Button = () => <button>Wrong path content</button>;' }] }]) {
    assert.throws(() => inspectRegistrySource(body, target('button')));
  }
  assert.throws(() => inspectRegistrySource({ name: 'linear-quality-all', type: 'registry:block', registryDependencies: ['/registry/wrong/globals.json'] }, target('all')));
});

test('live registry contract requires exact linked source responses and preserves all expected IDs', async t => {
  const ids = ['beam-custom', 'glassmorphic-dark', 'inset-dark', 'linear-quality', 'lumen-dark', 'tv-style'];
  let emptyBody = false;
  let wrongLink = null;
  const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    const origin = `http://127.0.0.1:${server.address().port}`;
    response.setHeader('content-type', 'text/html; charset=utf-8');
    if (url.pathname === '/sitemap.xml') { response.end(`<urlset>${ids.map(id => `<url><loc>${origin}/themes/${id}</loc></url>`).join('')}</urlset>`); return; }
    if (url.pathname === '/themes') { response.end(page(origin + '/themes', ids.map(id => `<a href="/themes/${id}">${id}</a>`).join(''))); return; }
    if (url.pathname.startsWith('/themes/')) {
      const id = url.pathname.split('/')[2];
      response.end(page(origin + url.pathname, wrongLink ? `<a href="${wrongLink.replaceAll('{origin}', origin).replaceAll('{id}', id)}">Source</a>`
        : ['all', 'globals', 'button'].map(item => `<a href="/registry/${id}/${item}.json">${item} source</a>`).join(''))); return;
    }
    const source = url.pathname.match(/^\/registry\/([^/]+)\/([^/]+)\.json$/);
    if (source) {
      const [, id, item] = source; response.setHeader('content-type', 'application/json');
      if (emptyBody && id === 'linear-quality' && item === 'button') { response.end(''); return; }
      response.end(JSON.stringify(item === 'all' ? { name: id + '-all', type: 'registry:block', registryDependencies: [`${origin}/registry/${id}/globals.json`, `${origin}/registry/${id}/button.json`] }
        : item === 'globals' ? { name: item, type: 'registry:style', meta: { globalsCss: ':root { --background: #fefefe; --foreground: #222222; }' } }
          : { name: item, type: 'registry:ui', files: [{ path: 'components/ui/button.tsx', content: 'export function Button() { return <button>Browse every design</button>; }' }] })); return;
    }
    response.statusCode = 404; response.end('Missing fixture route');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const config = { origin: `http://127.0.0.1:${server.address().port}`, entries: ids, expectedCount: 6, selectedThemeSamples: [] };
  const success = await verifyPublicSite(config);
  assert.deepEqual(success.failures, []);
  assert.equal(success.coverage.expected, 6); assert.equal(success.coverage.checkedDetails, 6);
  assert.equal(success.coverage.registrySourceItems, 18); assert.equal(success.coverage.rendered, 0);
  emptyBody = true;
  const failed = await verifyPublicSite(config);
  assert.ok(failed.failures.some(failure => failure.id === 'linear-quality' && failure.reason.includes('empty')));
  assert.equal(failed.coverage.checkedDetails, 6, 'A source failure cannot silently remove an expected detail.');
  emptyBody = false;
  for (const link of ['{origin}/registry/wrong-id/button.json', 'https://wrong-origin.test/registry/{id}/button.json',
    '{origin}/docs?preview=1&source=/registry/{id}/button.json', '{origin}/registry/{id}/button.json?preview=1']) {
    wrongLink = link;
    const invalid = await verifyPublicSite(config);
    assert.equal(invalid.registrySources.length, 0);
    assert.equal(invalid.failures.filter(failure => failure.reason === 'Detail has no ordinary preview or source-asset link.').length, ids.length, link);
    assert.equal(invalid.coverage.checkedDetails, ids.length);
  }
  await assert.rejects(verifyPublicSite({ ...config, expectedCount: 452 }), 'Explicit all452 expected count cannot be satisfied by a six-ID subset.');
});

test('source aliases qualify only through the explicit kind, package, path and query contract', () => {
  const origin = 'https://eidova.test', id = 'template-html-ppt-aurora';
  const source = { kind: 'design-templates', id: 'html-ppt', entrypoint: 'SKILL.md', previewPath: 'docs/readme/_theme-cell.html' };
  const reader = '/resources?resource=html-ppt&resource-kind=design-templates';
  const preview = '/api/resources/design-templates/html-ppt/preview?path=docs%2Freadme%2F_theme-cell.html';
  assert.equal(ordinarySourceLink(reader, id, origin, source).sourceId, 'html-ppt');
  assert.equal(ordinarySourceLink(reader + '&view=source', id, origin, source).type, 'resource-reader');
  assert.equal(ordinarySourceLink(reader + '&view=preview', id, origin, source).type, 'resource-reader');
  assert.equal(ordinarySourceLink(preview, id, origin, source).path, source.previewPath);
  assert.equal(ordinarySourceLink('/api/resources/design-templates/html-ppt/file?path=SKILL.md', id, origin, source).type, 'resource-file');
  for (const link of [reader, preview]) assert.equal(ordinarySourceLink(link, id, origin), null, 'Page links cannot authorize a package alias.');
  for (const link of [
    reader.replace('design-templates', 'plugins'), reader.replace('html-ppt', id), reader + '&preview=1', reader + '&resource=html-ppt', reader + '#source',
    origin.replace('eidova.test', 'user@eidova.test') + reader, 'https://wrong.test' + reader,
    preview.replace('_theme-cell.html', 'other.html'), preview + '&unused=true', preview + '&path=docs%2Freadme%2F_theme-cell.html',
    preview.replace('/design-templates/', '/plugins/'), preview.replace('/html-ppt/', '/wrong/'),
    preview.replace('/preview', '/nested/preview'), preview.replace('/preview', '/%70review'), preview.replace('/preview', '/../html-ppt/preview'),
    preview.replace('_theme-cell.html', '..%2F_theme-cell.html'), preview + '&mode=system',
    `/theme-assets/${id}/${'1'.repeat(64)}/source/index.html`, '/docs?preview=1&source=html-ppt',
  ]) assert.equal(ordinarySourceLink(link, id, origin, source), null, link);
  const traversal = '/api/resources/design-templates/html-ppt/../html-ppt/preview?path=docs%2Freadme%2F_theme-cell.html';
  const inspected = inspectPublicHtml(page(origin + '/themes/' + id, `<a href="${traversal}">Source</a>`), origin + '/themes/' + id);
  assert.equal(ordinarySourceLink(inspected.rawSourceLinks[0], id, origin, source), null, 'HTML extraction must preserve raw traversal for classification.');
});

test('mapped package fixtures preserve ten public IDs and validate actual manifest and source bytes', async t => {
  const template = { kind: 'design-templates', id: 'html-ppt', entrypoint: 'SKILL.md', previewPath: 'docs/readme/_theme-cell.html' };
  const plugin = { kind: 'plugins', id: 'examples-html-ppt-hermes-cyber-terminal', entrypoint: 'open-design.json', previewPath: 'example.html' };
  const entries = ['aurora', 'blueprint', 'catppuccin-mocha', 'rose-pine', 'midcentury', 'soft-pastel', 'solarized-light', 'terminal-green', 'vaporwave']
    .map(name => ({ id: 'template-html-ppt-' + name, expectedSource: template }));
  entries.push({ id: 'plugin-examples-html-ppt-hermes-cyber-terminal', expectedSource: plugin });
  let wrongLink = false, defect = null;
  const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1'), origin = `http://127.0.0.1:${server.address().port}`;
    response.setHeader('content-type', 'text/html; charset=utf-8');
    if (url.pathname === '/themes') { response.end(page(origin + '/themes', entries.map(entry => `<a href="/themes/${entry.id}">${entry.id}</a>`).join(''))); return; }
    if (url.pathname === '/sitemap.xml') { response.end(`<urlset>${entries.map(entry => `<url><loc>${origin}/themes/${entry.id}</loc></url>`).join('')}</urlset>`); return; }
    const entry = entries.find(entry => url.pathname === '/themes/' + entry.id);
    if (entry) {
      const source = entry.expectedSource;
      const kind = wrongLink ? source.kind === 'plugins' ? 'design-templates' : 'plugins' : source.kind;
      response.end(page(origin + url.pathname, `<a href="/resources?resource=${source.id}&amp;resource-kind=${kind}">Read retained source</a>`)); return;
    }
    const source = [template, plugin].find(source => url.pathname === `/api/resources/${source.kind}/${source.id}` || url.pathname === `/api/resources/${source.kind}/${source.id}/file`);
    if (source) {
      const content = defect === 'blank-body' ? ' '.repeat(80) : source === plugin
        ? JSON.stringify({ name: 'Hermes terminal example', files: ['example.html'], license: 'MIT' })
        : '# HTML presentation source\n\nBuild a complete presentation and keep the companion themes and notices together.\n';
      const bytes = Buffer.from(content), sha256 = createHash('sha256').update(bytes).digest('hex');
      if (url.pathname.endsWith('/file')) {
        assert.equal(url.searchParams.get('path'), source.entrypoint);
        response.setHeader('content-type', 'application/octet-stream'); response.end(defect === 'empty-file' ? '' : bytes); return;
      }
      response.setHeader('content-type', 'application/json');
      const file = { path: source.entrypoint, bytes: bytes.length, sha256: defect === 'wrong-digest' ? '0'.repeat(64) : sha256, binary: false };
      response.end(JSON.stringify({ kind: defect === 'wrong-kind' ? 'skills' : source.kind, id: defect === 'wrong-id' ? 'unrelated-package' : source.id,
        entrypoint: defect === 'wrong-entrypoint' ? 'README.md' : source.entrypoint, preview: { type: 'html', path: source.previewPath },
        files: [file, { path: source.previewPath, bytes: 100, sha256: '1'.repeat(64), binary: false, mimeType: 'text/html' }] })); return;
    }
    response.statusCode = 404; response.end('No fixture endpoint');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const config = { origin: `http://127.0.0.1:${server.address().port}`, entries, expectedCount: 10, selectedThemeSamples: [] };
  const missingMapping = await verifyPublicSite({ ...config, entries: entries.map(entry => entry.id) });
  assert.equal(missingMapping.failures.length, 10, 'Unmapped page URLs never establish trusted aliases.');
  const success = await verifyPublicSite(config);
  assert.deepEqual(success.failures, []);
  assert.equal(success.coverage.expected, 10); assert.equal(success.coverage.checkedDetails, 10); assert.equal(success.coverage.reachable, 10);
  assert.equal(success.resourceSources.length, 10); assert.ok(success.resourceSources.every(source => source.sourceBytes >= 32 && source.sha256.length === 64));
  wrongLink = true;
  const wrong = await verifyPublicSite(config); assert.equal(wrong.resourceSources.length, 0); assert.equal(wrong.failures.length, 10);
  wrongLink = false;
  for (const fault of ['wrong-kind', 'wrong-id', 'wrong-entrypoint', 'wrong-digest', 'empty-file', 'blank-body']) {
    defect = fault;
    const failed = await verifyPublicSite(config);
    assert.equal(failed.failures.length, 10, fault); assert.ok(failed.resourceSources.every(source => source.status === 'failed'), fault);
    assert.equal(failed.coverage.checkedDetails, 10, 'Source failure must retain every expected public ID.');
  }
  await assert.rejects(verifyPublicSite({ ...config, expectedCount: 452 }));
  await assert.rejects(verifyPublicSite({ ...config, expectedCount: 1, entries: [{ id: entries[0].id, expectedSource: { ...template, id: '../wrong' } }] }), /trusted resource kind and ID/);
});

test('pinned details require all three ordinary links and byte-exact responses independently of legacy packages', async t => {
  const id = 'atlas', revision = 'a'.repeat(64), base = `/theme-assets/${id}/${revision}/`;
  const sha = bytes => createHash('sha256').update(bytes).digest('hex');
  const preview = Buffer.from('<!doctype html><h1>Atlas — browse the collection</h1>');
  const archive = Buffer.from([31, 139, 8, 0, 200, 254, 255]);
  const entrypoint = 'pages/start.html';
  const manifest = { id, revision, entrypoint,
    files: [{ path: entrypoint, mimeType: 'text/html', bytes: preview.length, sha256: sha(preview) }],
    download: { path: 'source.tar.gz', bytes: archive.length, sha256: sha(archive) } };
  const bodies = new Map([['manifest.json', Buffer.from(JSON.stringify(manifest))], ['source/' + entrypoint, preview], ['source.tar.gz', archive]]);
  const source = { kind: 'design-templates', id: 'html-ppt', entrypoint: 'SKILL.md' };
  const legacy = Buffer.from('# Retained source\n\nOriginal presentation directions for authors.');
  const legacyPath = '/api/resources/design-templates/html-ppt';
  let changeLinks = html => html, breakLegacy = false, redirect = false;
  const server = createServer((request, response) => {
    const path = request.url;
    response.setHeader('content-type', 'text/html');
    if (path === '/themes') return response.end(page(origin + path, '<a href="/themes/atlas">Atlas</a>'));
    if (path === '/sitemap.xml') return response.end(`<urlset><url><loc>${origin}/themes/atlas</loc></url></urlset>`);
    if (path === '/themes/atlas') {
      const links = [...bodies.keys()].map(key => `<a href="${base}${key}">${key}</a>`).join('');
      return response.end(page(origin + path, changeLinks(links)));
    }
    if (path === legacyPath) {
      response.setHeader('content-type', 'application/json');
      return response.end(JSON.stringify({ ...source, files: [{ path: source.entrypoint, binary: false, bytes: legacy.length, sha256: sha(legacy) }] }));
    }
    if (path === legacyPath + '/file?path=SKILL.md') return response.end(breakLegacy ? Buffer.alloc(legacy.length) : legacy);
    if (path === base + 'source.tar.gz' && redirect) return response.writeHead(302, { location: '/archive' }).end();
    if (path === '/archive') return response.end(archive);
    if (path.startsWith(base) && bodies.has(path.slice(base.length))) return response.end(bodies.get(path.slice(base.length)));
    response.writeHead(404).end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const pin = { id, revision, manifestBytes: bodies.get('manifest.json').length, manifestSha256: sha(bodies.get('manifest.json')) };
  const run = (expectedVersionedSource = pin, expectedSource) => verifyPublicSite({ origin, selectedThemeSamples: [], entries: [{ id, expectedVersionedSource, expectedSource }] });
  const success = await run(pin, source);
  assert.deepEqual(success.failures, []);
  assert.equal(success.coverage.versionedSourceEntries, 1);
  assert.equal(success.versionedSources[0].previewSha256, sha(preview));
  assert.equal(success.versionedSources[0].archiveBytes, archive.length);
  assert.equal(success.resourceSources[0].sha256, sha(legacy));
  assert.deepEqual(success.resourceSources[0].linkedUrls, []);
  assert.deepEqual((await run({ id, revision, manifestSha256: pin.manifestSha256 })).failures, []);
  await assert.rejects(run({ ...pin, id: 'other' }), /expectedVersionedSource/);
  await assert.rejects(run({ ...pin, manifestSha256: undefined }), /expectedVersionedSource/);
  breakLegacy = true;
  const badAlias = await run(pin, source);
  assert.equal(badAlias.versionedSources[0].status, 'passed');
  assert.match(badAlias.failures[0].reason, /Mapped source file digest/);
  breakLegacy = false;
  for (const edit of [html => html.replace(base + 'manifest.json', 'https://other.test' + base + 'manifest.json'),
    html => html.replace('source/' + entrypoint, 'source/other.html'), html => html.replace('source.tar.gz', 'source.tar.gz?old=1'),
    html => html.replace(revision, 'b'.repeat(64)), html => `<script>${html}</script><a href="/resources?resource=html-ppt&amp;resource-kind=design-templates">Legacy</a>`]) {
    changeLinks = edit;
    const failed = await run(pin, source);
    assert.equal(failed.resourceSources[0].status, 'passed');
    assert.match(failed.failures[0].reason, /Missing ordinary link|different source revision/);
  }
  changeLinks = html => html;
  redirect = true;
  assert.match((await run()).failures[0].reason, /HTTP 302/);
  redirect = false;
  for (const [path, bytes] of bodies) {
    bodies.set(path, bytes.subarray(1));
    assert.match((await run()).failures[0].reason, /byte length mismatch/, path);
    bodies.set(path, Buffer.alloc(bytes.length));
    assert.match((await run()).failures[0].reason, /digest mismatch/, path);
    bodies.set(path, bytes);
  }
  for (const change of [{ id: 'other' }, { revision: 'b'.repeat(64) }, { files: [...manifest.files, ...manifest.files] }]) {
    const bytes = Buffer.from(JSON.stringify({ ...manifest, ...change }));
    bodies.set('manifest.json', bytes);
    const failed = await run({ ...pin, manifestBytes: bytes.length, manifestSha256: sha(bytes) });
    assert.match(failed.failures[0].reason, /differs from pin|indexed exactly once/);
  }
});
