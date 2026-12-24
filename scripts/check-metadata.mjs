import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { elements, inspectPublicHtml, renderedMarkup, visibleText } from './overhaul-public-contracts.mjs';

export const reviewOrigin = new URL(process.env.REVIEW_URL || 'http://127.0.0.1:5512').origin;
export const canonicalOrigin = new URL(process.env.WEBSITE_EXPECTED_CANONICAL_ORIGIN || 'https://eidova.vercel.app').origin;
const expectedBuildId = process.env.WEBSITE_EXPECTED_BUILD_ID;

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
  return { title: visibleText(title), description: value('description'), openGraphTitle: value('og:title', 'property'), twitterTitle: value('twitter:title'), openGraphDescription: value('og:description', 'property'), twitterDescription: value('twitter:description'), openGraphUrl: value('og:url', 'property'), canonicals };
}

export function assertSameContentUrl(actual, expected, message) {
  assert.equal(new URL(actual).href, new URL(expected).href, message);
}

export async function inspectRoute(path, canonicalPath, { expectedText, expectedTitle, minimumMainCharacters = 120 } = {}) {
  const page = await requestWebsite(path);
  assert.match(page.response.headers.get('content-type') || '', /text\/html/i, `${path}: expected an HTML document.`);
  const canonical = new URL(canonicalPath, canonicalOrigin).href;
  const inspection = inspectPublicHtml(page.text, new URL(path, reviewOrigin).href, { canonical, minimumMainCharacters });
  assert.deepEqual(inspection.failures, [], `${path}: ${inspection.failures.join(' ')}`);
  const metadata = readMetadata(page.text);
  assert.ok(metadata.title.includes('Eidova'), `${path}: title must identify Eidova.`);
  if (expectedTitle) assert.ok(metadata.title.includes(expectedTitle), `${path}: title must identify ${expectedTitle}.`);
  assert.ok(metadata.description.length >= 35, `${path}: missing useful search description.`);
  assert.ok(metadata.openGraphTitle.length > 0, `${path}: missing Open Graph title.`);
  assert.ok(metadata.twitterTitle.length > 0, `${path}: missing Twitter title.`);
  assert.equal(metadata.openGraphDescription, metadata.description, `${path}: Open Graph description differs.`);
  assert.equal(metadata.twitterDescription, metadata.description, `${path}: Twitter description differs.`);
  assertSameContentUrl(metadata.openGraphUrl, canonical, `${path}: Open Graph URL must match content identity.`);
  assert.ok(!new URL(metadata.canonicals[0].href, canonicalOrigin).searchParams.has('theme'), `${path}: theme leaked into canonical metadata.`);
  if (expectedText) assert.match(visibleText(page.text), expectedText, `${path}: expected server-rendered page content.`);
  return { ...page, metadata, inspection };
}

export async function checkMetadata() {
  const runtime = await requireNextProduction();
  const paths = [
    ['/', '/', /Build websites worth looking at\./],
    ['/docs', '/docs', /The manual\./],
    ['/setup', '/setup', /Connect your agent\./],
    ['/resources', '/resources', /Search resources/],
    ['/playground', '/playground', /Compare in context\./],
    ['/themes', '/themes', /themes/i],
    ['/themes?page=2', '/themes?page=2', /themes/i],
    ['/themes/artistic', '/themes/artistic', /Artistic/, 'Artistic website theme'],
    ['/?theme=artistic&mode=dark', '/', /Build websites worth looking at\./],
    ['/docs?theme=artistic&mode=light', '/docs', /The manual\./],
    ['/themes/artistic?theme=eidova-default&mode=system', '/themes/artistic', /Artistic/],
  ];
  for (const [path, canonical, expectedText, expectedTitle] of paths) await inspectRoute(path, canonical, { expectedText, expectedTitle });
  return { origin: runtime.origin, buildId: runtime.buildId, routes: paths.length, inspectedPaths: paths.map(([path]) => path), renderedBrowserReview: false };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  console.log(JSON.stringify(await checkMetadata()));
}
