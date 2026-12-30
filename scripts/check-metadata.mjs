import brand from '../src/brand.json' with { type: 'json' };
import assert from 'node:assert/strict';
import { closeSync, existsSync, fstatSync, openSync, readSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { THEME_PAGE_SIZE, themeDetailHref, themeListingHref } from '../src/catalog/model.ts';
import { canonicalContentHref } from '../src/lib/theme-selection.ts';
import { elements, inspectPublicHtml, renderedMarkup, visibleText } from './overhaul-public-contracts.mjs';

export const reviewOrigin = new URL(process.env.REVIEW_URL || 'http://127.0.0.1:5512').origin;
export const canonicalOrigin = new URL(process.env.WEBSITE_EXPECTED_CANONICAL_ORIGIN || 'https://eidova.129.225.71.234.sslip.io').origin;
const expectedBuildId = process.env.WEBSITE_EXPECTED_BUILD_ID;

export const SOURCE_FILES_PER_PAGE = 40;
const MAX_INDEX_JSON_BYTES = 8 * 1024 * 1024;
const MAX_MANIFEST_JSON_BYTES = 2 * 1024 * 1024;
const VALID_STATUSES = new Set(['inherited', 'implemented', 'verified']);
const HEX_64 = /^[a-f0-9]{64}$/;
const THEME_ID = /^[a-z0-9][a-z0-9_-]{0,80}$/;

const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function detailMetadataTitle(title, concept, sharedTitle) {
  return sharedTitle && concept?.name ? `${title} website theme — ${concept.name}` : `${title} website theme`;
}

export function readBoundedJson(fileUrl, maxBytes) {
  const fd = openSync(fileUrl, 'r');
  try {
    const stat = fstatSync(fd);
    assert.ok(stat.isFile(), `${fileUrl.pathname}: expected a regular file.`);
    assert.ok(stat.size > 0 && stat.size <= maxBytes, `${fileUrl.pathname}: file exceeds ${maxBytes} byte bound.`);
    const buffer = Buffer.allocUnsafe(stat.size + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const read = readSync(fd, buffer, offset, buffer.length - offset, offset);
      if (read === 0) break;
      offset += read;
    }
    assert.ok(offset > 0 && offset <= stat.size && offset <= maxBytes, `${fileUrl.pathname}: file changed or exceeded ${maxBytes} byte bound.`);
    return JSON.parse(buffer.subarray(0, offset).toString('utf8'));
  } finally {
    closeSync(fd);
  }
}

export async function requestWebsite(path, { status = 200, accept = 'text/html', redirect = 'manual' } = {}) {
  const response = await fetch(new URL(path, reviewOrigin), {
    headers: { Accept: accept, 'User-Agent': 'Eidova-production-contract-check' },
    redirect,
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, status, `${path}: expected HTTP ${status}, received ${response.status}. Use REVIEW_URL for a stable Next production server.`);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.ok(bytes.length <= 8 * 1024 * 1024, `${path}: response exceeds the check's 8 MiB bound.`);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff', `${path}: missing nosniff response header.`);
  return { response, bytes, text: bytes.toString('utf8') };
}

export function nextBuildId(html, headers) {
  const header = headers.get('x-nextjs-build-id');
  if (header) return header;
  for (const script of html.matchAll(/<script\b[^>]*>([^]*?)<\/script\s*>/gi)) {
    const call = script[1].match(/self\.__next_f\.push\((\[[^]*\])\)\s*;?\s*$/);
    if (!call) continue;
    let frame;
    try { frame = JSON.parse(call[1]); } catch { continue; } // Only inspect JSON frames; never execute page scripts.
    if (frame?.[0] !== 1 || typeof frame[1] !== 'string') continue;
    const id = frame[1].match(/"b"\s*:\s*"([^"\\]+)"/)?.[1];
    if (id) return id;
  }
  return null;
}

export async function requireNextProduction() {
  const health = await requestWebsite('/api/health', { accept: 'application/json' });
  assert.match(health.response.headers.get('content-type') || '', /application\/json/i);
  assert.deepEqual(JSON.parse(health.text), { status: 'ok', application: 'eidova-website', framework: 'nextjs' }, 'The target must be the native Eidova website, not a Vite or MCP server.');
  const home = await requestWebsite('/');
  assert.match(home.response.headers.get('content-type') || '', /text\/html/i);
  const buildId = nextBuildId(home.text, home.response.headers);
  assert.ok(buildId && buildId !== 'development', 'The target did not identify a production Next build. Run next start through the runtime owner; dev or shell-only HTML is not production evidence.');
  if (expectedBuildId) assert.equal(buildId, expectedBuildId, 'The served build differs from WEBSITE_EXPECTED_BUILD_ID.');
  assert.doesNotMatch(home.text, /\/@vite\/client|next-devtools|react-refresh|webpack-hmr/i, 'Development scripts are not a production gate.');
  return { origin: reviewOrigin, canonicalOrigin, buildId, home };
}

export function readMetadata(html) {
  const meta = elements(html, 'meta');
  const value = (key, field = 'name') => meta.find(item => item[field] === key)?.content || '';
  const canonicals = elements(html, 'link').filter(item => (item.rel || '').split(/\s+/).includes('canonical'));
  const title = renderedMarkup(html).match(/<title\b[^>]*>([^]*?)<\/title\s*>/i)?.[1] || '';
  return {
    title: visibleText(title),
    description: value('description'),
    robots: meta.filter(item => item.name?.toLowerCase() === 'robots').map(item => item.content),
    openGraphTitle: value('og:title', 'property'),
    twitterTitle: value('twitter:title'),
    openGraphDescription: value('og:description', 'property'),
    twitterDescription: value('twitter:description'),
    openGraphUrl: value('og:url', 'property'),
    openGraphImage: value('og:image', 'property'),
    twitterImage: value('twitter:image'),
    canonicals,
  };
}

export function assertSameContentUrl(actual, expected, message) {
  let actualHref;
  try {
    actualHref = new URL(actual).href;
  } catch {
    assert.fail(message ? `${message} (received ${JSON.stringify(actual)})` : `Invalid content URL: ${JSON.stringify(actual)}`);
  }
  assert.equal(actualHref, new URL(expected).href, message);
}

export function assertRouteMetadata(
  html,
  path,
  canonicalPath,
  {
    origin = reviewOrigin,
    canonicalOrigin: expectedCanonicalOrigin = canonicalOrigin,
    expectedText,
    expectedTitle,
    description,
    expectedImage,
    noindex = false,
    sourceFiles,
    expectedPaginationLinks,
    expectedThemeCount,
    minimumMainCharacters = 120,
  } = {},
) {
  const canonical = new URL(canonicalPath, expectedCanonicalOrigin).href;
  const metadata = readMetadata(html);
  const inspection = inspectPublicHtml(html, new URL(path, origin).href, { canonical, minimumMainCharacters });
  const failures = noindex
    ? inspection.failures.filter(failure => failure !== 'Indexable public page declares noindex.')
    : inspection.failures;
  assert.deepEqual(failures, [], `${path}: ${failures.join(' ')}`);
  if (noindex) {
    assert.deepEqual(metadata.robots, ['noindex, follow'], `${path}: non-indexable route must declare noindex, follow.`);
  }
  if (sourceFiles !== undefined) {
    const downloads = elements(html, 'a').filter(link => 'download' in link && link.href?.includes('/source/'));
    assert.deepEqual(downloads.map(link => link.href), sourceFiles, `${path}: source download links differ from manifest page.`);
  }
  assert.ok(metadata.title.includes(brand.name), `${path}: title must identify ${brand.name}.`);
  if (expectedTitle) {
    assert.ok(metadata.title.includes(expectedTitle), `${path}: title must identify ${expectedTitle}.`);
    assert.equal(metadata.openGraphTitle, expectedTitle, path);
    assert.equal(metadata.twitterTitle, expectedTitle, path);
  }
  assert.ok(metadata.description.length >= 35, `${path}: missing useful search description.`);
  if (description) assert.equal(metadata.description, description, path);
  assert.ok(metadata.openGraphTitle.length > 0, `${path}: missing Open Graph title.`);
  assert.ok(metadata.twitterTitle.length > 0, `${path}: missing Twitter title.`);
  assert.equal(metadata.openGraphDescription, metadata.description, `${path}: Open Graph description differs.`);
  assert.equal(metadata.twitterDescription, metadata.description, `${path}: Twitter description differs.`);
  assert.ok(metadata.openGraphUrl, `${path}: missing Open Graph URL.`);
  assertSameContentUrl(metadata.openGraphUrl, canonical, `${path}: Open Graph URL must match content identity.`);
  if (expectedImage) {
    const image = new URL(expectedImage, expectedCanonicalOrigin).href;
    assert.ok(metadata.openGraphImage, `${path}: missing Open Graph image.`);
    assert.ok(metadata.twitterImage, `${path}: missing Twitter image.`);
    assertSameContentUrl(metadata.openGraphImage, image, `${path}: Open Graph image differs.`);
    assertSameContentUrl(metadata.twitterImage, image, `${path}: Twitter image differs.`);
  }
  assert.ok(!new URL(metadata.canonicals[0].href, expectedCanonicalOrigin).searchParams.has('theme'), `${path}: theme leaked into canonical metadata.`);
  if (expectedText) {
    const renderedText = visibleText(html);
    for (const pattern of Array.isArray(expectedText) ? expectedText : [expectedText]) {
      assert.match(renderedText, pattern, `${path}: expected server-rendered page content.`);
    }
  }
  if (expectedPaginationLinks?.length) {
    const hrefs = new Set(elements(html, 'a').map(link => link.href).filter(Boolean).map(href => {
      const url = new URL(href, expectedCanonicalOrigin);
      return url.origin === expectedCanonicalOrigin ? canonicalContentHref(url.pathname + url.search) : url.href;
    }));
    for (const href of expectedPaginationLinks) {
      assert.ok(hrefs.has(href), `${path}: missing pagination link ${href}.`);
    }
  }
  if (expectedThemeCount !== undefined) {
    assert.equal(inspection.themeIdsLinked.length, expectedThemeCount, `${path}: unexpected listing card count.`);
  }
  return { metadata, inspection };
}

export async function inspectRoute(path, canonicalPath, options = {}) {
  const page = await requestWebsite(path);
  assert.match(page.response.headers.get('content-type') || '', /text\/html/i, `${path}: expected an HTML document.`);
  const checked = assertRouteMetadata(page.text, path, canonicalPath, options);
  return { ...page, ...checked };
}

export function loadCatalogMetadataIndex({ publicRoot = new URL('../public/', import.meta.url) } = {}) {
  const index = readBoundedJson(new URL('theme-assets/index.json', publicRoot), MAX_INDEX_JSON_BYTES);
  assert.equal(index?.schemaVersion, 1, 'Invalid public theme-assets index schemaVersion.');
  assert.ok(Array.isArray(index.entries) && index.entries.length > 0, 'Public theme-assets index has no entries.');

  const ids = new Set();
  const titleCounts = new Map();
  for (const entry of index.entries) {
    assert.match(entry.id || '', THEME_ID, `Invalid catalog theme ID: ${entry?.id}`);
    assert.ok(!ids.has(entry.id), `Duplicate ID in public theme-assets index: ${entry.id}`);
    ids.add(entry.id);
    assert.ok(typeof entry.title === 'string' && entry.title.trim(), `${entry.id}: missing theme title.`);
    assert.ok(VALID_STATUSES.has(entry.status), `${entry.id}: unsupported status ${entry.status}.`);
    titleCounts.set(entry.title, (titleCounts.get(entry.title) || 0) + 1);
  }

  const entries = index.entries.map(entry => {
    const sharedTitle = titleCounts.get(entry.title) > 1;
    const detailTitle = detailMetadataTitle(entry.title, entry.concept, sharedTitle);
    const hasInheritedShot = existsSync(new URL(`themes/${entry.id}.webp`, publicRoot));
    if (entry.status === 'inherited') {
      assert.equal(entry.revision, null, `${entry.id}: inherited entry must not set a source revision.`);
      assert.ok(!entry.screenshots?.length, `${entry.id}: inherited entry must not declare versioned screenshots.`);
      return {
        id: entry.id,
        title: entry.title,
        detailTitle,
        sharedTitle: sharedTitle && Boolean(entry.concept?.name),
        description: typeof entry.design?.summary === 'string' ? entry.design.summary : undefined,
        status: 'inherited',
        revision: null,
        screenshot: hasInheritedShot ? { url: `/themes/${entry.id}.webp`, retained: true } : null,
        sourceFiles: [],
      };
    }

    assert.match(entry.revision || '', HEX_64, `${entry.id}: invalid source revision.`);
    const manifestPath = `/theme-assets/${entry.id}/${entry.revision}/manifest.json`;
    assert.equal(entry.manifestUrl, manifestPath, `${entry.id}: unexpected manifestUrl ${entry.manifestUrl}.`);
    assert.ok(typeof entry.design?.summary === 'string' && entry.design.summary.trim(), `${entry.id}: missing design summary.`);
    const manifest = readBoundedJson(new URL(manifestPath.slice(1), publicRoot), MAX_MANIFEST_JSON_BYTES);
    assert.equal(manifest.id, entry.id, `${entry.id}: manifest ID mismatch.`);
    assert.equal(manifest.revision, entry.revision, `${entry.id}: manifest revision mismatch.`);
    assert.ok(Array.isArray(manifest.files), `${entry.id}: manifest files must be an array.`);

    const screenshots = entry.screenshots ?? [];
    assert.ok(Array.isArray(screenshots), `${entry.id}: screenshots must be an array.`);
    const screenshotPrefix = `/theme-assets/${entry.id}/${entry.revision}/screenshots/`;
    for (const shot of screenshots) {
      assert.ok(typeof shot?.url === 'string' && shot.url.startsWith(screenshotPrefix), `${entry.id}: invalid screenshot URL ${shot?.url}.`);
    }
    const sourceRoot = `/theme-assets/${entry.id}/${entry.revision}/source/`;
    const sourceFiles = manifest.files.map(file => {
      assert.ok(typeof file?.path === 'string' && file.path.length > 0, `${entry.id}: invalid manifest file entry.`);
      return sourceRoot + file.path;
    });
    return {
      id: entry.id,
      title: entry.title,
      detailTitle,
      sharedTitle: sharedTitle && Boolean(entry.concept?.name),
      description: entry.design.summary,
      status: entry.status,
      revision: entry.revision,
      screenshot: screenshots.find(shot => shot.view === 'standalone') ?? screenshots[0] ?? null,
      sourceFiles,
    };
  });

  return {
    total: entries.length,
    pageCount: Math.max(1, Math.ceil(entries.length / THEME_PAGE_SIZE)),
    entries,
  };
}

export function buildMetadataPlan(catalog) {
  const listingDescription = `Explore ${catalog.total} theme identities with design notes, source information and available website previews.`;
  const checks = [
    { kind: 'core', path: '/', canonical: '/', expectedTitle: `${brand.name} · Design systems for what comes next`, description: 'A design system for coding agents. Explore working components, original website directions and complete source. Build and review in your own project.', expectedImage: brand.socialImage, expectedText: /Build websites worth looking at\./ },
    { kind: 'core', path: '/foundations', canonical: '/foundations', expectedTitle: 'Foundations', description: `The typography, color, space and motion behind ${brand.name}. Explore semantic tokens in dark and light appearance and use the component examples.`, expectedImage: brand.socialImage, expectedText: /A point of view,/ },
    { kind: 'core', path: '/components', canonical: '/components', expectedTitle: 'Components', description: `Explore the components used to build ${brand.name}. Try buttons, forms, selection, dialogs, feedback and progress with implementation examples.`, expectedImage: brand.socialImage, expectedText: /The building blocks,/ },
    { kind: 'core', path: '/docs', canonical: '/docs', expectedTitle: 'The manual', description: `Connect your coding agent to ${brand.name}, plan a website, retrieve complete source and verify the rendered result. Tools, setup, local commands and API references.`, expectedImage: brand.socialImage, expectedText: /The manual\./ },
    { kind: 'core', path: '/setup', canonical: '/setup', expectedTitle: 'Connect your agent', description: `Connect Codex, Claude Code, Cursor, VS Code or another MCP client to ${brand.name}. Setup commands, configuration downloads and troubleshooting.`, expectedImage: brand.socialImage, expectedText: /Connect your agent\./ },
    { kind: 'core', path: '/resources', canonical: '/resources', expectedTitle: 'Resources', description: `Find design references, complete source files, previews and licenses in ${brand.name}’s resource library.`, expectedImage: brand.socialImage, expectedText: /Search resources/ },
    { kind: 'core', path: '/playground', canonical: '/playground', expectedTitle: 'Playground', description: `Explore complete website themes in an isolated preview, inspect their source and apply available designs to ${brand.name}.`, expectedImage: brand.socialImage, expectedText: /Compare in context\./ },
  ];

  for (let page = 1; page <= catalog.pageCount; page++) {
    const path = themeListingHref({ page });
    const first = (page - 1) * THEME_PAGE_SIZE + 1;
    const last = Math.min(catalog.total, page * THEME_PAGE_SIZE);
    checks.push({
      kind: 'listing',
      path,
      canonical: path,
      expectedTitle: page > 1 ? `Website themes — page ${page}` : 'Website themes',
      description: listingDescription,
      expectedImage: brand.socialImage,
      expectedText: new RegExp(`${first}–${last} of ${catalog.total} themes`),
      expectedThemeCount: last - first + 1,
      expectedPaginationLinks: [
        ...(page > 1 ? [themeListingHref({ page: page - 1 })] : []),
        ...(page < catalog.pageCount ? [themeListingHref({ page: page + 1 })] : []),
      ],
    });
  }

  for (const entry of catalog.entries) {
    const detailPath = themeDetailHref(entry.id);
    checks.push({
      kind: 'detail',
      path: detailPath,
      canonical: detailPath,
      expectedTitle: entry.detailTitle,
      description: entry.description,
      expectedImage: entry.screenshot ? entry.screenshot.url : brand.socialImage,
      expectedText: new RegExp(escapeRegExp(entry.title)),
    });

    const sourceBasePath = `${detailPath}/source`;
    const hasFiles = Boolean(entry.revision && entry.sourceFiles.length > 0);
    const sourceDescription = hasFiles
      ? `Inspect the versioned website source files and setup for ${entry.title}.`
      : entry.revision
        ? `The published source package for ${entry.title} does not have an available file listing.`
        : `The replacement website source for ${entry.title} is not packaged yet. Open its retained catalog source and license notices.`;
    const sourcePageCount = Math.max(1, Math.ceil(entry.sourceFiles.length / SOURCE_FILES_PER_PAGE));

    for (let filePage = 1; filePage <= sourcePageCount; filePage++) {
      const offset = (filePage - 1) * SOURCE_FILES_PER_PAGE;
      const pageFiles = entry.sourceFiles.slice(offset, offset + SOURCE_FILES_PER_PAGE);
      const path = filePage > 1 ? `${sourceBasePath}?file-page=${filePage}` : sourceBasePath;
      const expectedText = [new RegExp(`${escapeRegExp(entry.title)} source files`)];
      if (hasFiles) {
        expectedText.push(new RegExp(`${offset + 1}–${offset + pageFiles.length} of ${entry.sourceFiles.length} files`));
        if (sourcePageCount > 1) expectedText.push(new RegExp(`Page ${filePage} of ${sourcePageCount}`));
      } else {
        expectedText.push(entry.revision ? /No source file listing is available for this published revision\./ : /Retained catalog source/);
      }
      checks.push({
        kind: filePage > 1 ? 'source-page' : 'source',
        path,
        canonical: sourceBasePath,
        expectedTitle: `${entry.title} source`,
        description: sourceDescription,
        expectedImage: brand.socialImage,
        noindex: true,
        sourceFiles: hasFiles ? pageFiles : [],
        expectedPaginationLinks: [
          ...(filePage > 1 ? [filePage === 2 ? sourceBasePath : `${sourceBasePath}?file-page=${filePage - 1}`] : []),
          ...(filePage < sourcePageCount ? [`${sourceBasePath}?file-page=${filePage + 1}`] : []),
        ],
        expectedText,
      });
    }
  }

  const sample = catalog.entries.find(entry => entry.id === 'artistic') ?? catalog.entries[0];
  const samplePattern = new RegExp(escapeRegExp(sample.title));
  const sampleDetail = themeDetailHref(sample.id);
  checks.push(
    { kind: 'appearance', path: `/?theme=${sample.id}&mode=dark`, canonical: '/', expectedTitle: 'Eidova · Design systems for what comes next', expectedText: /Build websites worth looking at\./ },
    { kind: 'appearance', path: `/docs?theme=${sample.id}&mode=light`, canonical: '/docs', expectedTitle: 'The manual', expectedText: /The manual\./ },
    { kind: 'appearance', path: `/themes?page=2&theme=${sample.id}&mode=dark`, canonical: '/themes?page=2', expectedTitle: 'Website themes — page 2', description: listingDescription, expectedText: new RegExp(`${THEME_PAGE_SIZE + 1}–${Math.min(catalog.total, THEME_PAGE_SIZE * 2)} of ${catalog.total} themes`) },
    { kind: 'appearance', path: `${sampleDetail}?theme=eidova-default&mode=system`, canonical: sampleDetail, expectedTitle: sample.detailTitle, description: sample.description, expectedText: samplePattern },
    { kind: 'appearance', path: `${sampleDetail}/source?theme=eidova-default&mode=system`, canonical: `${sampleDetail}/source`, expectedTitle: `${sample.title} source`, noindex: true, expectedText: new RegExp(`${escapeRegExp(sample.title)} source files`) },
  );

  return checks;
}

export function selectLiveMetadataChecks(plan, catalog) {
  const byPath = new Map(plan.map(check => [check.path, check]));
  const selected = new Set();
  const add = check => { if (check) selected.add(check); };

  for (const check of plan) if (check.kind === 'core') add(check);
  add(byPath.get('/themes'));
  if (catalog.pageCount >= 2) add(byPath.get(themeListingHref({ page: 2 })));
  if (catalog.pageCount >= 3) add(byPath.get(themeListingHref({ page: catalog.pageCount })));

  const sample = catalog.entries.find(entry => entry.id === 'artistic') ?? catalog.entries[0];
  const shared = catalog.entries.find(entry => entry.sharedTitle);
  const withShot = catalog.entries.find(entry => entry.screenshot);
  const inherited = catalog.entries.find(entry => entry.status === 'inherited');
  const emptySource = catalog.entries.find(entry => entry.revision && entry.sourceFiles.length === 0);
  const multiPage = catalog.entries.find(entry => entry.sourceFiles.length > SOURCE_FILES_PER_PAGE);

  for (const entry of [sample, shared, withShot, inherited]) {
    if (entry) add(byPath.get(themeDetailHref(entry.id)));
  }
  const sourceBase = multiPage ?? sample;
  if (sourceBase) {
    const basePath = `${themeDetailHref(sourceBase.id)}/source`;
    add(byPath.get(basePath));
    if (multiPage) add(byPath.get(`${basePath}?file-page=2`));
  }
  for (const entry of [inherited, emptySource]) {
    if (entry) add(byPath.get(`${themeDetailHref(entry.id)}/source`));
  }
  for (const check of plan) if (check.kind === 'appearance') add(check);
  return [...selected];
}

export function verifySitemapXml(xml, expectedIds, pageCount, expectedOrigin = canonicalOrigin) {
  const urls = [...xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map(match => new URL(match[1].replaceAll('&amp;', '&')));
  assert.equal(new Set(urls.map(url => url.href)).size, urls.length, 'Sitemap must not repeat canonical targets.');
  for (const url of urls) {
    assert.equal(url.origin, expectedOrigin, `Unexpected sitemap origin: ${url.href}`);
    assert.equal(url.searchParams.has('theme'), false, `Sitemap leaked theme parameter: ${url.href}`);
    assert.equal(url.searchParams.has('mode'), false, `Sitemap leaked mode parameter: ${url.href}`);
    assert.equal(url.searchParams.has('page-theme'), false, `Sitemap leaked page-theme parameter: ${url.href}`);
    assert.ok(!url.pathname.startsWith('/showcase'), `Sitemap contains retired route: ${url.href}`);
  }
  const listingPaths = ['/themes', ...Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) => `/themes?page=${index + 2}`)];
  const actualPaths = new Set(urls.map(url => url.pathname + url.search));
  for (const path of ['/', '/components', '/foundations', '/playground', '/resources', '/docs', '/setup', ...listingPaths]) {
    assert.ok(actualPaths.has(path), `${path} missing from sitemap.`);
  }
  const actualListingPaths = urls.filter(url => url.pathname === '/themes').map(url => url.pathname + url.search).sort();
  assert.deepEqual(actualListingPaths, [...listingPaths].sort(), 'Sitemap listing pagination differs from catalog pageCount.');
  const actualIds = urls.flatMap(url => url.pathname.match(/^\/themes\/([^/]+)$/)?.slice(1) || []).map(decodeURIComponent).sort();
  assert.deepEqual(actualIds, [...expectedIds].sort(), 'Every original identity must remain in the generated native sitemap.');
  assert.equal(urls.length, 7 + listingPaths.length + expectedIds.length, 'Sitemap contains unexpected extra routes.');
  return { urls, actualListingPaths, actualIds };
}

async function runWithConcurrency(items, concurrency, worker) {
  let cursor = 0;
  const results = new Array(items.length);
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await worker(items[index], index);
    }
  }));
  return results;
}

export async function checkMetadata({
  publicRoot = new URL('../public/', import.meta.url),
  catalog,
  exhaustive = false,
  concurrency = 4,
} = {}) {
  const runtime = await requireNextProduction();
  const loadedCatalog = catalog ?? loadCatalogMetadataIndex({ publicRoot });
  const plan = buildMetadataPlan(loadedCatalog);
  const checks = exhaustive ? plan : selectLiveMetadataChecks(plan, loadedCatalog);
  const results = await runWithConcurrency(checks, concurrency, check => inspectRoute(check.path, check.canonical, check));
  if (exhaustive) {
    const listingIds = new Set();
    for (let index = 0; index < checks.length; index++) {
      if (checks[index].kind !== 'listing') continue;
      for (const id of results[index].inspection.themeIdsLinked) listingIds.add(decodeURIComponent(id));
    }
    assert.deepEqual([...listingIds].sort(), loadedCatalog.entries.map(entry => entry.id).sort(), 'Paginated listing routes must cover every catalog identity.');
  }
  return {
    origin: runtime.origin,
    buildId: runtime.buildId,
    mode: exhaustive ? 'exhaustive' : 'bounded',
    routes: checks.length,
    plannedRoutes: plan.length,
    inspectedPaths: checks.map(check => check.path),
    listingPages: loadedCatalog.pageCount,
    detailRoutes: loadedCatalog.entries.length,
    sourceRoutes: loadedCatalog.entries.length,
    paginatedSourceRoutes: plan.filter(check => check.kind === 'source-page').length,
    renderedBrowserReview: false,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  assert.ok(!args.length || (args.length === 1 && args[0] === '--all'), 'Expected only the optional --all flag.');
  console.log(JSON.stringify(await checkMetadata({ exhaustive: args[0] === '--all' })));
}
