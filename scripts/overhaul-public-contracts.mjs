import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const decode = text => text.replace(/&(?:amp|lt|gt|quot|apos|#39|#\d+|#x[\da-f]+);/gi, entity => {
  const named = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#39;': "'" };
  if (named[entity.toLowerCase()]) return named[entity.toLowerCase()];
  const numeric = entity.slice(2, -1);
  const value = /^x/i.test(numeric) ? parseInt(numeric.slice(1), 16) : Number(numeric);
  return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : entity;
});
export const renderedMarkup = html => html
  .replace(/<!--[^]*?-->/g, '')
  .replace(/<(script|style|template)\b[^>]*>[^]*?<\/\1\s*>/gi, '');

export function elements(html, tag) {
  const output = [];
  const expression = new RegExp(`<${tag}\\b([^>]*?)>`, 'gi');
  const markup = tag === 'script' ? html.replace(/<!--[^]*?-->/g, '')
    .replace(/(<script\b[^>]*>)[^]*?<\/script\s*>/gi, '$1') : renderedMarkup(html);
  for (const match of markup.matchAll(expression)) {
    const attributes = {};
    for (const attribute of match[1].matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      attributes[attribute[1].toLowerCase()] = decode(attribute[2] ?? attribute[3] ?? attribute[4] ?? '');
    }
    output.push(attributes);
  }
  return output;
}
export const visibleText = html => decode(renderedMarkup(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());

export async function requireNextProduction({ origin, mode = 'candidate', expectedBuildId = process.env.WEBSITE_EXPECTED_BUILD_ID,
  buildIdPath = new URL('../.next/BUILD_ID', import.meta.url) } = {}) {
  assert.ok(mode === 'candidate' || mode === 'baseline', 'Build currency mode must be candidate or baseline.');
  if (mode === 'baseline') return null;
  const { nextBuildId } = await import('./check-metadata.mjs');
  let response;
  try { response = await fetch(new URL('/', origin), { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(10000) }); }
  catch (error) { throw new Error(`Production build identity unavailable from ${origin}: ${error.message}`, { cause: error }); }
  assert.equal(response.status, 200, 'Production build identity request must return HTTP200.');
  assert.match(response.headers.get('content-type') || '', /text\/html/i, 'Production build identity must come from HTML.');
  const html = await response.text();
  const buildId = nextBuildId(html, response.headers);
  assert.ok(buildId && buildId !== 'development', 'Production build identity unavailable: served HTML/header has no production Next build ID.');
  assert.doesNotMatch(html, /\/@vite\/client|next-devtools|react-refresh|webpack-hmr/i, 'Development scripts cannot establish production build currency.');
  let diskBuildId;
  try { diskBuildId = (await readFile(buildIdPath, 'utf8')).trim(); }
  catch (error) { throw new Error(`Production build identity unavailable: cannot read disk BUILD_ID at ${buildIdPath}: ${error.message}`, { cause: error }); }
  assert.ok(diskBuildId && diskBuildId !== 'development', `Production disk build identity unavailable at ${buildIdPath}.`);
  assert.equal(buildId, diskBuildId, `Production build currency mismatch: served ${buildId}, disk ${diskBuildId}. Freeze generation/builds and have the runtime owner serve the matching build before verification.`);
  if (expectedBuildId !== undefined) {
    assert.ok(typeof expectedBuildId === 'string' && expectedBuildId.trim(), 'Explicit expected production build identity must be nonempty.');
    assert.equal(buildId, expectedBuildId, `Production build currency mismatch: served ${buildId}, expected ${expectedBuildId}.`);
  }
  return { buildId, diskBuildId };
}

export function canonicalFor(url) {
  const canonical = new URL(url);
  canonical.searchParams.delete('theme');
  canonical.searchParams.delete('mode');
  canonical.hash = '';
  return canonical;
}
export function inspectPublicHtml(html, url, options = {}) {
  const failures = [];
  const markup = renderedMarkup(html);
  const main = markup.match(/<main\b[^>]*>([^]*?)<\/main\s*>/i)?.[1] || '';
  const text = visibleText(main);
  if (text.length < (options.minimumMainCharacters ?? 120)) failures.push('Raw HTML lacks substantive main content.');
  if (!/<h1\b[^>]*>[^]*?<\/h1\s*>/i.test(main)) failures.push('Raw HTML lacks a main h1.');
  const canonicals = elements(html, 'link').filter(link => (link.rel || '').toLowerCase().split(/\s+/).includes('canonical'));
  const expectedCanonical = options.canonical || canonicalFor(url).href;
  const canonicalUrls = canonicals.map(link => { try { return new URL(link.href, url).href; } catch { return null; } });
  if (canonicalUrls.length !== 1 || canonicalUrls[0] !== expectedCanonical) failures.push('Canonical mismatch: expected ' + expectedCanonical);
  if (elements(html, 'meta').some(meta => /^(robots|googlebot)$/i.test(meta.name || '') && /\bnoindex\b/i.test(meta.content || ''))) failures.push('Indexable public page declares noindex.');
  const anchorHrefs = elements(html, 'a').map(link => link.href).filter(Boolean);
  const rawSourceLinks = anchorHrefs.filter(link => /\/(?:registry|theme-assets|resources|api\/resources)(?:[/?#]|$)/.test(link));
  const links = anchorHrefs.flatMap(link => {
    try { return [new URL(link, url).href]; } catch { return []; }
  });
  const assets = [...elements(html, 'link').filter(link => /(?:stylesheet|preload|modulepreload)/i.test(link.rel || '')).map(link => link.href),
    ...elements(html, 'script').map(script => script.src)].filter(Boolean);
  const implementationIds = [...new Set(assets.flatMap(asset => {
    const path = new URL(asset, url).pathname;
    const match = path.match(/^\/theme-assets\/([^/]+)\/[^/]+\/(?!.*(?:screenshot|thumbnail))/);
    return match ? [decodeURIComponent(match[1])] : [];
  }))];
  if (options.selectedTheme && implementationIds.some(id => id !== options.selectedTheme)) failures.push('Initial HTML loads an unselected theme implementation.');
  return { failures, mainTextCharacters: text.length, canonicalUrls, links, rawSourceLinks, implementationIds,
    themeIdsLinked: [...new Set(links.flatMap(link => new URL(link).pathname.match(/^\/themes\/([^/]+)\/?$/)?.slice(1) || []))] };
}

export function registrySourceLink(link, id, origin) {
  if (typeof link !== 'string' || /[%\\]/.test(link) || /\/(?:\.|\.\.)(?:\/|$)/.test(link)) return null;
  try {
    const url = new URL(link, origin);
    if (url.origin !== new URL(origin).origin || url.username || url.password || url.search || url.hash) return null;
    const match = url.pathname.match(/^\/registry\/([a-z0-9][a-z0-9_-]{0,80})\/([a-z0-9_][a-z0-9_-]{0,80})\.json$/);
    if (!match || match[1] !== id) return null;
    return { url: url.href, id, item: match[2] };
  } catch { return null; }
}

const resourceKinds = ['design-systems', 'design-templates', 'plugins', 'templates', 'catalogs', 'skills'];
const safeIdentity = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,80}$/.test(value);
const safeSourcePath = value => typeof value === 'string' && value.length > 0 && value.length <= 1000
  && !/[\\:%?#\x00-\x1f]/.test(value) && !value.split('/').some(part => !part || part === '.' || part === '..');
function exactQuery(params, allowed) {
  return [...params.keys()].every((key, index, keys) => allowed.includes(key) && keys.indexOf(key) === index);
}
export function ordinarySourceLink(link, id, origin, expectedSource) {
  try {
    if (typeof link !== 'string' || /[\\\x00-\x1f]/.test(link) || /\/(?:\.|\.\.)(?:\/|[?#]|$)/.test(link)) return null;
    const url = new URL(link, origin);
    if (url.origin !== new URL(origin).origin || url.username || url.password || url.hash || /%/.test(url.pathname)) return null;
    const parts = url.pathname.split('/'), params = url.searchParams;
    if (parts[1] === 'theme-assets') return !expectedSource && parts[2] === id && /^[a-f\d]{64}$/.test(parts[3] || '') && !url.search
      && (parts.length === 5 && ['manifest.json', 'source.tar.gz'].includes(parts[4]) || parts[4] === 'source' && safeSourcePath(parts.slice(5).join('/')))
      ? { url: url.href, type: 'versioned-source' } : null;
    const sourceId = expectedSource?.id ?? id;
    if (url.pathname === '/resources') {
      const kind = params.get('resource-kind'), view = params.get('view');
      return params.get('resource') === sourceId && resourceKinds.includes(kind) && (!expectedSource || kind === expectedSource.kind)
        && exactQuery(params, ['resource', 'resource-kind', 'view']) && (view === null || ['source', 'preview'].includes(view))
        ? { url: url.href, type: 'resource-reader', sourceKind: kind, sourceId } : null;
    }
    if (parts.length !== 6 || parts[1] !== 'api' || parts[2] !== 'resources' || !resourceKinds.includes(parts[3])
      || parts[4] !== sourceId || expectedSource && parts[3] !== expectedSource.kind || !['file', 'preview'].includes(parts[5])) return null;
    const path = params.get('path'), expectedPath = parts[5] === 'preview' ? expectedSource?.previewPath : expectedSource?.entrypoint;
    if (!safeSourcePath(path) || expectedSource && (!expectedPath || path !== expectedPath)
      || !exactQuery(params, parts[5] === 'preview' ? ['path', 'mode'] : ['path'])
      || params.has('mode') && !['light', 'dark'].includes(params.get('mode'))) return null;
    return { url: url.href, type: 'resource-' + parts[5], sourceKind: parts[3], sourceId, path };
  } catch { return null; }
}

const isDigest = value => typeof value === 'string' && /^[a-f\d]{64}$/.test(value);

async function readVersionedSource(pin, links, origin, config) {
  const base = `${origin}/theme-assets/${pin.id}/${pin.revision}/`;
  const urls = new Set();
  for (const link of links) {
    const target = ordinarySourceLink(link, pin.id, origin);
    if (target?.type !== 'versioned-source') continue;
    assert.ok(target.url.startsWith(base), 'Detail links a different source revision.');
    urls.add(target.url);
  }
  async function read(path, expectedBytes, sha256, limit) {
    const url = base + path;
    assert.ok(urls.has(url), `Missing ordinary link to pinned ${path}.`);
    assert.ok(isDigest(sha256), `Invalid ${path} SHA-256.`);
    assert.ok(expectedBytes === undefined && path === 'manifest.json' || Number.isSafeInteger(expectedBytes) && expectedBytes > 0 && expectedBytes <= limit,
      `Invalid ${path} byte length.`);
    const response = await fetch(url, { signal: AbortSignal.timeout(config.timeoutMs || 15000), redirect: 'manual' });
    assert.equal(response.status, 200, `${path} returned HTTP ${response.status}.`);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.ok(bytes.length > 0 && bytes.length <= limit && (expectedBytes === undefined || bytes.length === expectedBytes), `${path} byte length mismatch.`);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, `${path} digest mismatch.`);
    return bytes;
  }
  const bytes = await read('manifest.json', pin.manifestBytes, pin.manifestSha256, config.maximumSourceManifestBytes || 2000000);
  const manifest = JSON.parse(bytes.toString('utf8'));
  assert.equal(manifest.id, pin.id, 'Manifest ID differs from pin.');
  assert.equal(manifest.revision, pin.revision, 'Manifest revision differs from pin.');
  const { entrypoint, download } = manifest;
  assert.ok(safeSourcePath(entrypoint) && Array.isArray(manifest.files), 'Invalid versioned entrypoint or file index.');
  const members = manifest.files.filter(file => file.path === entrypoint);
  assert.equal(members.length, 1, 'Versioned entrypoint must be indexed exactly once.');
  const [preview] = members;
  assert.equal(preview.mimeType, 'text/html', 'Versioned preview must be HTML.');
  assert.equal(download?.path, 'source.tar.gz', 'Invalid versioned archive path.');
  await read('source/' + entrypoint, preview.bytes, preview.sha256, config.maximumSourceBytes || 2000000);
  await read(download.path, download.bytes, download.sha256, config.maximumArchiveBytes || 32000000);
  return { revision: pin.revision, manifestUrl: base + 'manifest.json', manifestBytes: bytes.length, manifestSha256: pin.manifestSha256,
    entrypoint, previewUrl: base + 'source/' + entrypoint, previewBytes: preview.bytes, previewSha256: preview.sha256,
    archiveUrl: base + download.path, archiveBytes: download.bytes, archiveSha256: download.sha256 };
}

async function readExpectedSource(source, origin, config) {
  const endpoint = new URL(`/api/resources/${source.kind}/${source.id}`, origin);
  const response = await fetch(endpoint, { signal: AbortSignal.timeout(config.timeoutMs || 15000), redirect: 'manual' });
  assert.equal(response.status, 200, 'Mapped source manifest returned HTTP ' + response.status);
  assert.match(response.headers.get('content-type') || '', /^application\/(?:json|[\w.+-]+\+json)(?:;|$)/i);
  const manifestBytes = Buffer.from(await response.arrayBuffer());
  assert.ok(manifestBytes.length > 0 && manifestBytes.length <= (config.maximumSourceManifestBytes || 2000000), 'Mapped source manifest is empty or exceeds its byte bound.');
  const manifest = JSON.parse(manifestBytes.toString('utf8'));
  assert.equal(manifest.kind, source.kind, 'Mapped source manifest kind differs from trusted expectation.');
  assert.equal(manifest.id, source.id, 'Mapped source manifest ID differs from trusted expectation.');
  assert.ok(Array.isArray(manifest.files) && manifest.files.length > 0 && manifest.files.length <= 20000, 'Mapped source manifest needs bounded file membership.');
  assert.ok(safeSourcePath(manifest.entrypoint), 'Mapped source entrypoint is unsafe.');
  if (source.entrypoint) assert.equal(manifest.entrypoint, source.entrypoint, 'Mapped source entrypoint differs from trusted expectation.');
  if (source.previewPath) {
    assert.equal(manifest.preview?.path, source.previewPath, 'Mapped preview path differs from trusted expectation.');
    assert.ok(manifest.files.some(file => file.path === source.previewPath && file.mimeType === 'text/html'), 'Mapped preview is not an indexed HTML file.');
  }
  const members = manifest.files.filter(file => file.path === manifest.entrypoint);
  assert.equal(members.length, 1, 'Mapped entrypoint needs exactly one indexed source file.');
  const member = members[0];
  assert.ok(member.binary === false && Number.isSafeInteger(member.bytes) && member.bytes >= 32 && member.bytes <= (config.maximumSourceBytes || 2000000), 'Mapped entrypoint must be substantive bounded text source.');
  assert.match(member.sha256 || '', /^[a-f\d]{64}$/);
  const fileUrl = new URL(endpoint.href + '/file'); fileUrl.searchParams.set('path', manifest.entrypoint);
  const fileResponse = await fetch(fileUrl, { signal: AbortSignal.timeout(config.timeoutMs || 15000), redirect: 'manual' });
  assert.equal(fileResponse.status, 200, 'Mapped source file returned HTTP ' + fileResponse.status);
  const bytes = Buffer.from(await fileResponse.arrayBuffer());
  assert.equal(bytes.length, member.bytes, 'Mapped source file byte length differs from its manifest.');
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha256, member.sha256, 'Mapped source file digest differs from its manifest.');
  const text = bytes.toString('utf8').trim(); assert.ok(text.length >= 32 && !text.includes('\u0000'), 'Mapped source body is empty or not meaningful text.');
  if (/\.json$/i.test(manifest.entrypoint)) {
    const body = JSON.parse(text); assert.ok(body && typeof body === 'object' && Object.keys(body).length > 0, 'Mapped JSON source is empty.');
  }
  return { manifestUrl: endpoint.href, sourceUrl: fileUrl.href, sourceKind: source.kind, sourceId: source.id, entrypoint: manifest.entrypoint,
    manifestBytes: manifestBytes.length, sourceBytes: bytes.length, sha256, sourceCharacters: text.length };
}

export function inspectRegistrySource(body, target) {
  assert.ok(body && typeof body === 'object' && !Array.isArray(body), 'Registry response must be an object.');
  const expectedName = target.item === 'all' ? target.id + '-all' : target.item;
  assert.equal(body.name, expectedName, 'Registry response item identity does not match its exact source URL.');
  assert.match(body.type || '', /^registry:(?:ui|block|style|file|component)$/);
  if (target.item === 'all') {
    assert.ok(Array.isArray(body.registryDependencies) && body.registryDependencies.length > 0 && body.registryDependencies.length <= 512,
      'Registry index needs a bounded nonempty dependency list.');
    const items = body.registryDependencies.map(link => {
      const url = new URL(link, target.url);
      // The source service may advertise a different public host through a local proxy.
      // Validate identity without following or granting trust to that advertised origin.
      const dependency = registrySourceLink(url.pathname, target.id, new URL(target.url).origin);
      assert.ok(dependency && dependency.item !== 'all' && !url.search && !url.hash, 'Registry index contains an unrelated or invalid dependency.');
      return dependency.item;
    });
    return { kind: 'index', item: target.item, dependencyItems: [...new Set(items)], sourceCharacters: 0 };
  }
  const css = typeof body.meta?.globalsCss === 'string' ? body.meta.globalsCss.trim() : '';
  if (target.item === 'globals' && css.length >= 32 && /[^{}]+\{[^{}]*[\w-]+\s*:[^{}]+\}/s.test(css)) {
    return { kind: 'css', item: target.item, sourceCharacters: css.length };
  }
  const files = Array.isArray(body.files) ? body.files.filter(file => file && typeof file.path === 'string'
    && !/^(?:[a-z]+:|\/)|\\|(?:^|\/)\.{1,2}(?:\/|$)/i.test(file.path)
    && /\.(?:[cm]?[jt]sx?|css|html)$/.test(file.path) && typeof file.content === 'string'
    && file.content.trim().length >= 32 && /[{}<>;=:]/.test(file.content)) : [];
  assert.ok(files.length, 'Registry item has no nonempty CSS or component source file.');
  return { kind: target.item === 'globals' ? 'css' : 'component', item: target.item,
    sourceCharacters: files.reduce((sum, file) => sum + file.content.trim().length, 0), files: files.map(file => file.path) };
}

async function readRegistrySource(target, config) {
  const response = await fetch(target.url, { signal: AbortSignal.timeout(config.timeoutMs || 15000), redirect: 'manual' });
  assert.equal(response.status, 200, 'Registry source returned HTTP ' + response.status);
  assert.match(response.headers.get('content-type') || '', /^application\/(?:json|[\w.+-]+\+json)(?:;|$)/i, 'Registry source must return JSON.');
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.ok(bytes.length > 0 && bytes.length <= (config.maximumRegistryBytes || 2000000), 'Registry response body is empty or exceeds its byte bound.');
  return { url: target.url, decodedBodyBytes: bytes.length, ...inspectRegistrySource(JSON.parse(bytes.toString('utf8')), target) };
}

export async function verifyPublicSite(config) {
  const origin = new URL(config.origin).origin;
  const canonicalOrigin = new URL(config.canonicalOrigin || origin).origin;
  const entries = config.entries;
  assert.ok(Array.isArray(entries) && entries.length, 'Provide explicit expected entries, including every original catalog ID.');
  const ids = entries.map(entry => typeof entry === 'string' ? entry : entry.id);
  assert.ok(ids.every(safeIdentity), 'Expected IDs must be safe stable catalog identities.');
  assert.equal(new Set(ids).size, ids.length, 'Expected IDs must be unique.');
  if (config.expectedCount) assert.equal(ids.length, config.expectedCount);
  const expectedSources = new Map();
  const versionPins = new Map();
  for (const entry of entries) {
    if (typeof entry === 'string') continue;
    const pin = entry.expectedVersionedSource;
    if (pin !== undefined) {
      assert.ok(pin?.id === entry.id && isDigest(pin.revision) && isDigest(pin.manifestSha256),
        'expectedVersionedSource requires the public ID, revision and manifest SHA-256.');
      assert.ok(Object.keys(pin).every(key => ['id', 'revision', 'manifestBytes', 'manifestSha256'].includes(key)), 'Unknown expectedVersionedSource field.');
      versionPins.set(entry.id, pin);
    }
    if (entry.expectedSource === undefined) continue;
    const source = entry.expectedSource;
    assert.ok(source && typeof source === 'object' && !Array.isArray(source) && resourceKinds.includes(source.kind) && safeIdentity(source.id), 'expectedSource requires a trusted resource kind and ID.');
    assert.ok(Object.keys(source).every(key => ['kind', 'id', 'entrypoint', 'previewPath'].includes(key)), 'Unknown expectedSource field.');
    for (const key of ['entrypoint', 'previewPath']) if (source[key] !== undefined) assert.ok(safeSourcePath(source[key]), 'Unsafe expectedSource ' + key);
    expectedSources.set(entry.id, source);
  }
  const receipt = { schemaVersion: 1, origin, canonicalOrigin, startedAt: new Date().toISOString(),
    expectedIds: ids, conditions: { renderer: false, browserInterception: false, endpoint: 'Live HTTP',
      scope: 'Exhaustive raw-HTML detail and ordinary-link reachability checks; no rendered/aesthetic/interaction approval.' },
    expectedSources: Object.fromEntries(expectedSources), pages: [], failures: [], reachableIds: [], sitemapIds: [], selectedAssets: [], registrySources: [], resourceSources: [], unavailableMcp: 'Not tested by this script; stop/block MCP only under its owner handoff.' };
  if (versionPins.size) {
    receipt.expectedVersionedSources = Object.fromEntries(versionPins);
    receipt.versionedSources = [];
  }
  async function get(path, canonical, selectedTheme) {
    const url = new URL(path, origin).href;
    const started = performance.now();
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(config.timeoutMs || 15000), redirect: 'manual' });
      const body = Buffer.from(await response.arrayBuffer());
      assert.equal(response.status, 200, 'HTTP ' + response.status + ' at ' + url);
      assert.ok(body.length <= (config.maximumHtmlBytes || 4000000), 'Unbounded public HTML at ' + url);
      assert.match(response.headers.get('content-type') || '', /text\/html/i);
      const html = body.toString('utf8');
      const result = inspectPublicHtml(html, url, { canonical, selectedTheme,
        minimumMainCharacters: config.minimumMainCharacters || 120 });
      if (!result.failures.length && config.onPage) {
        try { config.onPage(path, html, canonical, selectedTheme); }
        catch (error) { result.failures.push(error.message); }
      }
      const page = { path, status: 'passed', elapsedMs: performance.now() - started, decodedBodyBytes: body.length, ...result };
      if (result.failures.length) page.status = 'failed';
      receipt.pages.push(page);
      for (const reason of result.failures) receipt.failures.push({ path, reason });
      return result;
    } catch (error) { receipt.pages.push({ path, status: 'failed', error: error.message }); receipt.failures.push({ path, reason: error.message }); return null; }
  }
  const listingRoot = config.listingPath || '/themes';
  const queue = [listingRoot], visited = new Set(), reachable = new Set();
  while (queue.length) {
    const path = queue.shift();
    if (visited.has(path)) continue;
    visited.add(path);
    assert.ok(visited.size <= (config.maximumListingPages || 100), 'Listing pagination exceeded explicit bound.');
    const result = await get(path, canonicalFor(new URL(path, canonicalOrigin)).href);
    if (!result) continue;
    for (const id of result.themeIdsLinked) reachable.add(id);
    const linked = result.themeIdsLinked.filter(id => ids.includes(id));
    if (linked.length > (config.maximumListingEntries || 48)) receipt.failures.push({ path, reason: 'Listing exceeds bounded card budget: ' + linked.length });
    for (const link of result.links) {
      const parsed = new URL(link);
      if (parsed.origin === origin && parsed.pathname === new URL(listingRoot, origin).pathname && parsed.searchParams.has('page') && !parsed.searchParams.has('theme')) {
        queue.push(parsed.pathname + parsed.search);
      }
    }
  }
  receipt.reachableIds = [...reachable].sort();
  for (const id of ids) if (!reachable.has(id)) receipt.failures.push({ id, reason: 'Not reachable through ordinary paginated listing links.' });
  let nextIndex = 0;
  await Promise.all(Array.from({ length: Math.min(config.concurrency || 4, ids.length) }, async () => {
    while (nextIndex < ids.length) {
      const id = ids[nextIndex++];
      const path = '/themes/' + encodeURIComponent(id);
      const result = await get(path, new URL(path, canonicalOrigin).href);
      if (!result) continue;
      const pin = versionPins.get(id);
      if (pin) {
        try { receipt.versionedSources.push({ id, status: 'passed', ...await readVersionedSource(pin, result.rawSourceLinks, origin, config) }); }
        catch (error) { receipt.versionedSources.push({ id, status: 'failed', error: error.message }); receipt.failures.push({ id, reason: 'Versioned source contract failed: ' + error.message }); }
      }
      const expectedSource = expectedSources.get(id);
      const ordinary = result.rawSourceLinks.map(link => ordinarySourceLink(link, id, origin, expectedSource)).filter(Boolean);
      if (expectedSource) {
        // Versioned details link the new release. The retained package still needs its own byte check.
        if (!pin && !ordinary.length) receipt.failures.push({ id, reason: 'Detail has no ordinary link matching its trusted source mapping.' });
        else {
          try { receipt.resourceSources.push({ id, status: 'passed', linkedUrls: ordinary.map(target => target.url), ...await readExpectedSource(expectedSource, origin, config) }); }
          catch (error) { receipt.resourceSources.push({ id, status: 'failed', error: error.message }); receipt.failures.push({ id, reason: 'Mapped source contract failed: ' + error.message }); }
        }
      } else if (!pin && !ordinary.length) {
        const targets = [...new Set(result.rawSourceLinks)].map(link => registrySourceLink(link, id, origin)).filter(Boolean);
        if (!targets.length) receipt.failures.push({ id, reason: 'Detail has no ordinary preview or source-asset link.' });
        else {
          const sources = [];
          for (const target of targets) {
            try { sources.push({ id, status: 'passed', ...await readRegistrySource(target, config) }); }
            catch (error) { sources.push({ id, url: target.url, status: 'failed', error: error.message }); receipt.failures.push({ id, reason: 'Registry source contract failed: ' + error.message }); }
          }
          receipt.registrySources.push(...sources);
          if (!sources.some(source => source.status === 'passed' && source.kind !== 'index' && source.sourceCharacters > 0)) {
            receipt.failures.push({ id, reason: 'Registry detail needs actual nonempty CSS or component source; an index alone is insufficient.' });
          }
        }
      }
    }
  }));
  for (const id of config.selectedThemeSamples || ids.slice(0, 2)) for (const path of ['/', '/docs']) {
    const request = path + '?theme=' + encodeURIComponent(id);
    const result = await get(request, new URL(path, canonicalOrigin).href, id);
    if (result) receipt.selectedAssets.push({ path: request, ids: result.implementationIds });
  }
  try {
    const response = await fetch(new URL('/sitemap.xml', origin), { signal: AbortSignal.timeout(config.timeoutMs || 15000), redirect: 'manual' });
    assert.equal(response.status, 200);
    const xml = await response.text();
    const locations = [...xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)].map(match => decode(match[1]));
    receipt.sitemapIds = locations.flatMap(url => new URL(url).pathname.match(/^\/themes\/([^/]+)\/?$/)?.slice(1) || []).sort();
    for (const id of ids) if (!receipt.sitemapIds.includes(id)) receipt.failures.push({ id, reason: 'Canonical theme detail missing from sitemap.' });
    for (const url of locations) if (new URL(url).searchParams.has('theme')) receipt.failures.push({ url, reason: 'Sitemap contains appearance-only URL.' });
    receipt.sitemapLocations = locations.length;
  } catch (error) { receipt.failures.push({ path: '/sitemap.xml', reason: error.message }); }
  receipt.finishedAt = new Date().toISOString();
  receipt.coverage = { expected: ids.length, checkedDetails: receipt.pages.filter(page => /^\/themes\/[^/?]+$/.test(page.path)).length,
    listingPages: visited.size, reachable: ids.filter(id => reachable.has(id)).length,
    registrySourceItems: receipt.registrySources.length, mappedSourceEntries: receipt.resourceSources.length, rendered: 0, interactions: 0 };
  if (versionPins.size) receipt.coverage.versionedSourceEntries = receipt.versionedSources.length;
  return receipt;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  assert.ok(process.env.OVERHAUL_PUBLIC_CONFIG, 'Set OVERHAUL_PUBLIC_CONFIG to an explicit expectation JSON file.');
  assert.ok(process.env.OVERHAUL_EVIDENCE_DIR, 'Set OVERHAUL_EVIDENCE_DIR to your owned evidence directory.');
  const config = JSON.parse(await readFile(process.env.OVERHAUL_PUBLIC_CONFIG, 'utf8'));
  const receipt = await verifyPublicSite(config);
  const output = resolve(process.env.OVERHAUL_EVIDENCE_DIR, 'public-contracts.json');
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(receipt, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify({ output, coverage: receipt.coverage, failures: receipt.failures.length, renderedApproval: false }));
  if (receipt.failures.length) process.exitCode = 1;
}
