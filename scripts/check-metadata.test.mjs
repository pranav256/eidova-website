import brand from '../src/brand.json' with { type: 'json' };
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { THEME_PAGE_SIZE, themeDetailHref, themeListingHref } from '../src/catalog/model.ts';
import { elements, visibleText } from './overhaul-public-contracts.mjs';
import {
  assertRouteMetadata,
  assertSameContentUrl,
  buildMetadataPlan,
  canonicalOrigin,
  checkMetadata,
  inspectRoute,
  loadCatalogMetadataIndex,
  nextBuildId,
  readBoundedJson,
  readMetadata,
  requestWebsite,
  requireNextProduction,
  selectLiveMetadataChecks,
  SOURCE_FILES_PER_PAGE,
  verifySitemapXml,
} from './check-metadata.mjs';

const catalog = loadCatalogMetadataIndex();
const plan = buildMetadataPlan(catalog);

test('metadata URL comparison accepts equivalent roots and reports route-specific failures for missing values', () => {
  assert.doesNotThrow(() => assertSameContentUrl('https://eidova.129.225.71.234.sslip.io', 'https://eidova.129.225.71.234.sslip.io/'));
  assert.doesNotThrow(() => assertSameContentUrl('https://eidova.129.225.71.234.sslip.io/', 'https://eidova.129.225.71.234.sslip.io'));
  for (const other of ['https://other.vercel.app/', 'https://eidova.129.225.71.234.sslip.io/docs', 'https://eidova.129.225.71.234.sslip.io/?page=2']) {
    assert.throws(() => assertSameContentUrl(other, 'https://eidova.129.225.71.234.sslip.io/'), assert.AssertionError);
  }
  assert.throws(() => assertSameContentUrl('', 'https://eidova.129.225.71.234.sslip.io/docs', '/docs: Open Graph URL mismatch'), /\/docs: Open Graph URL mismatch/);
  assert.throws(() => assertSameContentUrl('https://eidova.129.225.71.234.sslip.io/docs/', 'https://eidova.129.225.71.234.sslip.io/docs'), assert.AssertionError);
});

test('metadata parser reads real tags while ignoring serialized scripts', () => {
  const html = '<html><head><title>Eidova &amp; source</title><meta content="Eidova &amp; source" property="og:title"><meta content="Eidova &amp; source" name="twitter:title"><meta content="A useful &amp; clear description" name="description"><link href="https://eidova.test/docs" rel="canonical"></head><body><script>const fake = \'<meta name="description" content="fake"><link rel="canonical" href="https://fake.test">\';</script></body></html>';
  const metadata = readMetadata(html);
  assert.equal(metadata.title, 'Eidova & source');
  assert.equal(metadata.openGraphTitle, 'Eidova & source');
  assert.equal(metadata.twitterTitle, 'Eidova & source');
  assert.equal(metadata.description, 'A useful & clear description');
  assert.deepEqual(metadata.canonicals.map(link => link.href), ['https://eidova.test/docs']);
});

test('metadata parser identifies serialized Next build frames without executing scripts', () => {
  const flight = JSON.stringify([1, '0:{"b":"stable-build-123","c":["","docs"]}\n']);
  assert.equal(nextBuildId(`<script>self.__next_f.push(${flight})</script>`, new Headers()), 'stable-build-123');
  assert.equal(nextBuildId('<script>self.__next_f.push(malicious())</script>', new Headers()), null);
  assert.equal(nextBuildId('<script>const text = "b:fake";</script>', new Headers()), null);
  assert.equal(nextBuildId('', new Headers({ 'x-nextjs-build-id': 'response-build' })), 'response-build');
});

test('bounded JSON reader enforces byte limits and rejects missing or oversized files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'eidova-metadata-bound-'));
  try {
    const validFile = join(dir, 'small.json');
    writeFileSync(validFile, JSON.stringify({ ok: true }), 'utf8');
    assert.deepEqual(readBoundedJson(pathToFileURL(validFile), 128), { ok: true });
    assert.throws(() => readBoundedJson(pathToFileURL(validFile), 4), /exceeds 4 byte bound/);
    assert.throws(() => readBoundedJson(pathToFileURL(join(dir, 'missing.json')), 128), /ENOENT/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('catalog metadata index enforces strict inherited contracts and retained screenshots', () => {
  const dir = mkdtempSync(join(tmpdir(), 'eidova-metadata-index-'));
  try {
    mkdirSync(join(dir, 'theme-assets'), { recursive: true });
    mkdirSync(join(dir, 'themes'), { recursive: true });
    writeFileSync(join(dir, 'themes', 'retained-shot.webp'), 'fake', 'utf8');
    const writeIndex = entries => writeFileSync(join(dir, 'theme-assets', 'index.json'), JSON.stringify({ schemaVersion: 1, entries }), 'utf8');

    writeIndex([
      { id: 'retained-shot', title: 'Retained Shot', status: 'inherited', revision: null },
      { id: 'retained-plain', title: 'Retained Plain', status: 'inherited', revision: null },
    ]);
    const loaded = loadCatalogMetadataIndex({ publicRoot: pathToFileURL(dir + '/') });
    assert.equal(loaded.entries[0].screenshot?.url, '/themes/retained-shot.webp');
    assert.equal(loaded.entries[0].screenshot?.retained, true);
    assert.equal(loaded.entries[0].detailTitle, 'Retained Shot website theme');
    assert.equal(loaded.entries[1].screenshot, null);

    writeIndex([{ id: 'bad-implemented', title: 'Bad', status: 'implemented', revision: null }]);
    assert.throws(() => loadCatalogMetadataIndex({ publicRoot: pathToFileURL(dir + '/') }), /invalid source revision/);

    writeIndex([{ id: 'bad-inherited', title: 'Bad', status: 'inherited', revision: 'a'.repeat(64) }]);
    assert.throws(() => loadCatalogMetadataIndex({ publicRoot: pathToFileURL(dir + '/') }), /must not set a source revision/);

    writeIndex([{ id: 'bad-shot', title: 'Bad', status: 'inherited', revision: null, screenshots: [{ url: '/themes/bad-shot.webp' }] }]);
    assert.throws(() => loadCatalogMetadataIndex({ publicRoot: pathToFileURL(dir + '/') }), /must not declare versioned screenshots/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('catalog metadata index and offline plan cover all identities, listing pages, shared titles and multi-page sources', () => {
  assert.equal(catalog.pageCount, Math.ceil(catalog.total / THEME_PAGE_SIZE));
  const listings = plan.filter(item => item.kind === 'listing');
  assert.equal(listings.length, catalog.pageCount);
  assert.equal(listings[0].path, '/themes');
  assert.equal(listings.at(-1).path, themeListingHref({ page: catalog.pageCount }));
  assert.equal(listings.at(-1).expectedThemeCount, catalog.total - (catalog.pageCount - 1) * THEME_PAGE_SIZE);
  assert.equal(plan.filter(item => item.kind === 'detail').length, catalog.total);
  assert.equal(plan.filter(item => item.kind === 'source').length, catalog.total);

  const shared = catalog.entries.filter(entry => entry.sharedTitle);
  assert.ok(shared.length > 0, 'Expected at least one shared-title entry for disambiguation coverage.');
  for (const entry of shared) {
    assert.match(entry.detailTitle, /^.+ website theme — .+$/);
    const detailCheck = plan.find(item => item.path === themeDetailHref(entry.id));
    assert.equal(detailCheck?.expectedTitle, entry.detailTitle);
  }

  const multiPage = catalog.entries.find(entry => entry.sourceFiles.length > SOURCE_FILES_PER_PAGE);
  assert.ok(multiPage, 'Expected at least one multi-page source entry.');
  const multiPageChecks = plan.filter(item => item.path.startsWith(`${themeDetailHref(multiPage.id)}/source`));
  assert.equal(multiPageChecks.length, Math.ceil(multiPage.sourceFiles.length / SOURCE_FILES_PER_PAGE));
  assert.equal(multiPageChecks[0].sourceFiles.length, SOURCE_FILES_PER_PAGE);
  assert.equal(multiPageChecks[1].path, `${themeDetailHref(multiPage.id)}/source?file-page=2`);
  assert.equal(multiPageChecks[1].canonical, `${themeDetailHref(multiPage.id)}/source`);
  assert.equal(multiPageChecks[1].sourceFiles.length, Math.min(SOURCE_FILES_PER_PAGE, multiPage.sourceFiles.length - SOURCE_FILES_PER_PAGE));
  assert.ok(multiPageChecks[1].expectedPaginationLinks.includes(`${themeDetailHref(multiPage.id)}/source`));

  const bounded = selectLiveMetadataChecks(plan, catalog);
  assert.ok(bounded.length <= 24, `Default live metadata budget should stay bounded (got ${bounded.length}).`);
  assert.ok(bounded.some(item => item.path === themeDetailHref(shared[0].id)));
  assert.ok(bounded.some(item => item.path === `${themeDetailHref(multiPage.id)}/source`));
  assert.ok(bounded.some(item => item.path === `${themeDetailHref(multiPage.id)}/source?file-page=2`));
  assert.ok(bounded.some(item => item.path === themeListingHref({ page: catalog.pageCount })));
});

test('route metadata checks enforce titles, noindex, download slices, pagination and route-specific OG diagnostics', () => {
  const revision = 'b'.repeat(64);
  const file1 = `/theme-assets/example/${revision}/source/index.html`;
  const file2 = `/theme-assets/example/${revision}/source/styles.css`;
  const desc = 'Inspect the versioned website source files and setup for Example.';
  const makeHtml = ({
    title = 'Example source · Eidova',
    ogTitle = 'Example source',
    robots = 'noindex, follow',
    canonical = 'https://eidova.129.225.71.234.sslip.io/themes/example/source',
    ogUrl = 'https://eidova.129.225.71.234.sslip.io/themes/example/source',
    ogImage = 'https://eidova.129.225.71.234.sslip.io' + brand.socialImage,
    twitterImage = 'https://eidova.129.225.71.234.sslip.io' + brand.socialImage,
    downloads = [file2],
    prevHref = '/themes/example/source',
  } = {}) => `<html><head>
    <title>${title}</title>
    <meta name="description" content="${desc}">
    ${robots ? `<meta name="robots" content="${robots}">` : ''}
    <meta property="og:title" content="${ogTitle}">
    <meta name="twitter:title" content="${ogTitle}">
    <meta property="og:description" content="${desc}">
    <meta name="twitter:description" content="${desc}">
    ${ogUrl ? `<meta property="og:url" content="${ogUrl}">` : ''}
    ${ogImage ? `<meta property="og:image" content="${ogImage}">` : ''}
    ${twitterImage ? `<meta name="twitter:image" content="${twitterImage}">` : ''}
    <link rel="canonical" href="${canonical}">
  </head><body><main>
    <h1>Example source files</h1>
    <p>Versioned source files, assets and notices for this implementation. Every listed file belongs to the same source revision.</p>
    <p>41–41 of 41 files</p>
    <ul>${downloads.map(href => `<li><a href="${href}" download>Download</a></li>`).join('')}</ul>
    <nav aria-label="Source file pages">${prevHref ? `<a href="${prevHref}">Previous files</a>` : ''}<span>Page 2 of 2</span></nav>
  </main></body></html>`;

  const sourcePath = '/themes/example/source?file-page=2';
  const baseOptions = { expectedTitle: 'Example source', description: desc, expectedImage: brand.socialImage, noindex: true, sourceFiles: [file2], expectedPaginationLinks: ['/themes/example/source'], expectedText: [/41–41 of 41 files/, /Page 2 of 2/] };

  assert.doesNotThrow(() => assertRouteMetadata(makeHtml(), sourcePath, '/themes/example/source', baseOptions));
  assert.doesNotThrow(() => assertRouteMetadata(makeHtml({ prevHref: '/themes/example/source?mode=dark' }), sourcePath, '/themes/example/source', baseOptions));
  assert.throws(() => assertRouteMetadata(makeHtml({ title: 'Eidova website theme', robots: '', canonical: 'https://eidova.129.225.71.234.sslip.io/themes/artistic', ogUrl: 'https://eidova.129.225.71.234.sslip.io/themes/artistic' }), '/themes/artistic', '/themes/artistic', { expectedTitle: 'Artistic website theme' }), /title must identify Artistic website theme/);
  assert.throws(() => assertRouteMetadata(makeHtml({ robots: '' }), sourcePath, '/themes/example/source', baseOptions), /noindex, follow/);
  assert.throws(() => assertRouteMetadata(makeHtml({ downloads: [file1, file2] }), sourcePath, '/themes/example/source', baseOptions), /source download links differ/);
  assert.throws(() => assertRouteMetadata(makeHtml({ canonical: 'https://eidova.129.225.71.234.sslip.io/themes/example/source?file-page=2' }), sourcePath, '/themes/example/source', baseOptions), /Canonical mismatch/);
  assert.throws(() => assertRouteMetadata(makeHtml({ ogUrl: '' }), sourcePath, '/themes/example/source', baseOptions), /\/themes\/example\/source\?file-page=2: missing Open Graph URL/);
  assert.throws(() => assertRouteMetadata(makeHtml({ ogImage: '' }), sourcePath, '/themes/example/source', baseOptions), /\/themes\/example\/source\?file-page=2: missing Open Graph image/);
  assert.throws(() => assertRouteMetadata(makeHtml({ twitterImage: '' }), sourcePath, '/themes/example/source', baseOptions), /\/themes\/example\/source\?file-page=2: missing Twitter image/);
  assert.throws(() => assertRouteMetadata(makeHtml({ ogImage: 'https://eidova.129.225.71.234.sslip.io/wrong.png' }), sourcePath, '/themes/example/source', baseOptions), /Open Graph image differs/);
  assert.throws(() => assertRouteMetadata(makeHtml({ prevHref: '' }), sourcePath, '/themes/example/source', baseOptions), /missing pagination link/);
  assert.throws(() => assertRouteMetadata(makeHtml({ canonical: 'https://eidova.129.225.71.234.sslip.io/themes/example', ogUrl: 'https://eidova.129.225.71.234.sslip.io/themes/example' }), '/themes/example', '/themes/example', { expectedTitle: 'Example source' }), /Indexable public page declares noindex/);
});

test('sitemap verification helper enforces listing pagination and all expected identities', () => {
  const ids = ['alpha', 'beta'];
  const buildXml = paths => `<urlset>${paths.map(path => `<url><loc>${canonicalOrigin}${path.replaceAll('&', '&amp;')}</loc></url>`).join('')}</urlset>`;
  assert.doesNotThrow(() => verifySitemapXml(buildXml(['/', '/components', '/foundations', '/themes', '/playground', '/resources', '/docs', '/setup', '/themes?page=2', '/themes?page=3', '/themes/alpha', '/themes/beta']), ids, 3, canonicalOrigin));
  assert.throws(() => verifySitemapXml(buildXml(['/', '/components', '/foundations', '/themes', '/playground', '/resources', '/docs', '/setup', '/themes?page=2', '/themes/alpha', '/themes/beta']), ids, 3, canonicalOrigin), /\/themes\?page=3 missing/);
  assert.throws(() => verifySitemapXml(buildXml(['/', '/components', '/foundations', '/themes', '/playground', '/resources', '/docs', '/setup', '/themes?page=2', '/themes?page=3', '/themes?page=4', '/themes/alpha', '/themes/beta']), ids, 3, canonicalOrigin), /listing pagination differs/);
});

test('native production routes expose bounded representative and boundary metadata', async () => {
  const expected = selectLiveMetadataChecks(plan, catalog);
  const receipt = await checkMetadata({ catalog });
  assert.equal(receipt.mode, 'bounded');
  assert.equal(receipt.routes, expected.length);
  assert.equal(receipt.plannedRoutes, plan.length);
  assert.deepEqual([...receipt.inspectedPaths].sort(), expected.map(item => item.path).sort());
  assert.ok(receipt.buildId);
});

test('theme actions wait for hydration before accepting input on a direct detail visit', async () => {
  const { text } = await inspectRoute('/themes/dithered', '/themes/dithered');
  const buttons = elements(text, 'button').filter(attrs => attrs.class?.split(/\s+/).includes('site-theme-button'));
  assert.ok(buttons.some(button => button['aria-pressed'] === 'false'), 'Missing Apply button');
  for (const button of buttons) assert.ok('disabled' in button, 'Theme button enabled before hydration');
});

test('server header and footer links carry appearance without changing their content canonical', async () => {
  const { text } = await inspectRoute('/?theme=artistic&mode=dark', '/');
  for (const tag of ['header', 'footer']) {
    const markup = text.match(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'i'))?.[0];
    assert.ok(markup, `Expected the actual server-rendered ${tag}.`);
    const links = elements(markup, 'a').filter(link => link.href?.startsWith('/') &&
      ['/', '/themes', '/components', '/foundations', '/docs', '/setup', '/resources', '/playground'].includes(new URL(link.href, canonicalOrigin).pathname));
    assert.ok(links.length >= 5, `${tag} must retain the connected product routes.`);
    for (const link of links) {
      const url = new URL(link.href, canonicalOrigin);
      assert.equal(url.searchParams.get('theme'), 'artistic', `${tag}: ${link.href}`);
      assert.equal(url.searchParams.get('mode'), 'dark', `${tag}: ${link.href}`);
    }
  }
});

test('server appearance starts dark and preserves explicit light, system and invalid-mode fallbacks', async () => {
  for (const [query, appearance] of [['', 'dark'], ['?mode=light', 'light'], ['?mode=system', 'system'], ['?mode=', 'system'], ['?mode=invalid', 'system']]) {
    const { text } = await inspectRoute('/components' + query, '/components');
    const frame = elements(text, 'div').find(attrs => attrs.class?.split(/\s+/).includes('site-theme-frame'));
    assert.equal(frame?.['data-appearance'], appearance, query || 'No mode query');
  }
});

test('home metadata describes the design system and the actual server body links to discovery', async () => {
  await requireNextProduction();
  const { text, metadata } = await inspectRoute('/', '/');
  for (const content of [metadata.description, metadata.openGraphDescription, metadata.twitterDescription]) {
    assert.match(content, /design system/i);
    assert.match(content, /working components/i);
    assert.match(content, /complete source/i);
    assert.match(content, /coding agent/i);
  }
  assert.match(metadata.title, /^Eidova\b/i);
  assert.match(metadata.title, /design systems/i);
  const links = elements(text, 'a').map(link => link.href).filter(Boolean);
  const paths = links.filter(href => href.startsWith('/')).map(href => new URL(href, canonicalOrigin).pathname);
  for (const path of ['/themes', '/components', '/foundations', '/playground', '/setup']) assert.ok(paths.includes(path), path + ' must be an ordinary HTML link.');
  const body = visibleText(text);
  for (const promise of [new RegExp(`${catalog.total} design directions`, 'i'), /build with the source/i, /design system/i, /connect your agent once/i, /coding agent/i]) {
    assert.match(body, promise);
  }
  assert.ok(!links.some(href => /^\/showcase(?:[/?#]|$)/.test(href)), 'Discovery must use current product routes.');
});

test('sitemap retains native content routes, all listing pages and all identities without appearance variants', async () => {
  const { text } = await requestWebsite('/sitemap.xml', { accept: 'application/xml' });
  const { readFile } = await import('node:fs/promises');
  const resources = JSON.parse(await readFile(new URL('../src/resource-catalog.json', import.meta.url), 'utf8'));
  const systems = JSON.parse(await readFile(new URL('../src/catalog-themes.json', import.meta.url), 'utf8'));
  const expected = [...resources.entries.filter(entry => ['Website themes', 'Draft website themes'].includes(entry.category)).map(entry => entry.id), ...Object.keys(systems)].sort();
  assert.equal(expected.length, catalog.total);
  verifySitemapXml(text, expected, catalog.pageCount, canonicalOrigin);
});

test('native missing and retired routes return 404 instead of rendering the home page', async () => {
  for (const route of ['/missing-eidova-page', '/studio', '/showcase']) {
    const { text } = await requestWebsite(route, { status: 404 });
    assert.match(visibleText(text), /This page is not here\./);
  }
});
