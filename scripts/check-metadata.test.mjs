import assert from 'node:assert/strict';
import test from 'node:test';
import { elements, visibleText } from './overhaul-public-contracts.mjs';
import { assertSameContentUrl, canonicalOrigin, checkMetadata, inspectRoute, nextBuildId, readMetadata, requestWebsite, requireNextProduction } from './check-metadata.mjs';

test('metadata URL comparison accepts equivalent roots while rejecting different content identities', () => {
  assert.doesNotThrow(() => assertSameContentUrl('https://eidova.vercel.app', 'https://eidova.vercel.app/'));
  assert.doesNotThrow(() => assertSameContentUrl('https://eidova.vercel.app/', 'https://eidova.vercel.app'));
  for (const other of ['https://other.vercel.app/', 'https://eidova.vercel.app/docs', 'https://eidova.vercel.app/?page=2']) {
    assert.throws(() => assertSameContentUrl(other, 'https://eidova.vercel.app/'), assert.AssertionError);
  }
  assert.throws(() => assertSameContentUrl('https://eidova.vercel.app/themes?page=3', 'https://eidova.vercel.app/themes?page=2'), assert.AssertionError);
  assert.throws(() => assertSameContentUrl('https://eidova.vercel.app/docs/', 'https://eidova.vercel.app/docs'), assert.AssertionError);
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

test('theme detail title contract rejects a generic title and accepts its catalog entry', async () => {
  const originalFetch = globalThis.fetch;
  let html = `<html><head><title>Eidova website theme</title><link rel="canonical" href="https://eidova.vercel.app/themes/artistic"></head><body><main><h1>Artistic</h1><p>${'Useful server-rendered design notes. '.repeat(5)}</p></main></body></html>`;
  globalThis.fetch = async () => new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'x-content-type-options': 'nosniff' } });
  try {
    await assert.rejects(inspectRoute('/themes/artistic', '/themes/artistic', { expectedTitle: 'Artistic website theme' }), /title must identify Artistic website theme/);
    html = `<html><head><title>Artistic website theme · Eidova</title><meta name="description" content="A useful theme description with enough detail for search."><meta property="og:title" content="Artistic website theme"><meta name="twitter:title" content="Artistic website theme"><meta property="og:description" content="A useful theme description with enough detail for search."><meta name="twitter:description" content="A useful theme description with enough detail for search."><meta property="og:url" content="https://eidova.vercel.app/themes/artistic"><link rel="canonical" href="https://eidova.vercel.app/themes/artistic"></head><body><main><h1>Artistic</h1><p>${'Useful server-rendered design notes. '.repeat(5)}</p></main></body></html>`;
    const page = await inspectRoute('/themes/artistic', '/themes/artistic', { expectedTitle: 'Artistic website theme' });
    assert.equal(page.metadata.title, 'Artistic website theme · Eidova');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('metadata parser identifies serialized Next build frames without executing scripts', () => {
  const flight = JSON.stringify([1, '0:{"b":"stable-build-123","c":["","docs"]}\n']);
  assert.equal(nextBuildId(`<script>self.__next_f.push(${flight})</script>`, new Headers()), 'stable-build-123');
  assert.equal(nextBuildId('<script>self.__next_f.push(malicious())</script>', new Headers()), null);
  assert.equal(nextBuildId('<script>const text = "b:fake";</script>', new Headers()), null);
  assert.equal(nextBuildId('', new Headers({ 'x-nextjs-build-id': 'response-build' })), 'response-build');
});

test('native production routes expose useful HTML and content-identity metadata', async () => {
  const receipt = await checkMetadata();
  const expected = [
    '/', '/docs', '/setup', '/resources', '/playground', '/themes', '/themes?page=2', '/themes/artistic',
    '/?theme=artistic&mode=dark', '/docs?theme=artistic&mode=light', '/themes/artistic?theme=eidova-default&mode=system',
  ];
  assert.equal(receipt.routes, expected.length);
  assert.deepEqual([...receipt.inspectedPaths].sort(), expected.sort());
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
      ['/', '/themes', '/docs', '/setup', '/resources', '/playground'].includes(new URL(link.href, canonicalOrigin).pathname));
    assert.ok(links.length >= 5, `${tag} must retain the connected product routes.`);
    for (const link of links) {
      const url = new URL(link.href, canonicalOrigin);
      assert.equal(url.searchParams.get('theme'), 'artistic', `${tag}: ${link.href}`);
      assert.equal(url.searchParams.get('mode'), 'dark', `${tag}: ${link.href}`);
    }
  }
});

test('home metadata describes the workflow and the actual server body links to discovery', async () => {
  await requireNextProduction();
  const { text, metadata } = await inspectRoute('/', '/');
  for (const content of [metadata.description, metadata.openGraphDescription, metadata.twitterDescription]) {
    assert.match(content, /website blueprints/i);
    assert.match(content, /reference research/i);
    assert.match(content, /review tools/i);
    assert.match(content, /coding agent/i);
  }
  assert.match(metadata.title, /^Eidova\b/i);
  assert.match(metadata.title, /website/i);
  const links = elements(text, 'a').map(link => link.href);
  assert.ok(links.includes('/themes'), 'Discovery must be an ordinary HTML link.');
  assert.ok(links.includes('/playground'));
  assert.ok(links.includes('/setup'));
  const body = visibleText(text);
  for (const promise of [/browse 452 themes/i, /website source/i, /design guidance/i, /review what it builds/i, /coding agent/i])
    assert.match(body, promise);
  assert.ok(!links.some(href => /^\/showcase(?:[/?#]|$)/.test(href)), 'Discovery must use current product routes.');
});

test('sitemap retains native content routes, catalog pagination and all452 identities without appearance variants', async () => {
  const { text } = await requestWebsite('/sitemap.xml', { accept: 'application/xml' });
  const urls = [...text.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map(match => new URL(match[1].replaceAll('&amp;', '&')));
  assert.equal(new Set(urls.map(url => url.href)).size, urls.length, 'Sitemap must not repeat canonical targets.');
  for (const url of urls) {
    assert.equal(url.origin, canonicalOrigin);
    assert.equal(url.searchParams.has('theme'), false);
    assert.equal(url.searchParams.has('mode'), false);
    assert.equal(url.searchParams.has('page-theme'), false);
    assert.ok(!url.pathname.startsWith('/showcase'));
  }
  for (const path of ['/', '/themes', '/playground', '/resources', '/docs', '/setup', '/themes?page=2']) assert.ok(urls.some(url => url.pathname + url.search === path), `${path} missing from sitemap.`);
  const { readFile } = await import('node:fs/promises');
  const resources = JSON.parse(await readFile(new URL('../src/resource-catalog.json', import.meta.url), 'utf8'));
  const systems = JSON.parse(await readFile(new URL('../src/catalog-themes.json', import.meta.url), 'utf8'));
  const expected = [...resources.entries.filter(entry => ['Website themes', 'Draft website themes'].includes(entry.category)).map(entry => entry.id), ...Object.keys(systems)].sort();
  const actual = urls.flatMap(url => url.pathname.match(/^\/themes\/([^/]+)$/)?.slice(1) || []).map(decodeURIComponent).sort();
  assert.equal(expected.length, 452);
  assert.deepEqual(actual, expected, 'Every original identity must remain in the generated native sitemap.');
});

test('native missing and retired routes return404 instead of rendering the home page', async () => {
  for (const route of ['/missing-eidova-page', '/studio', '/showcase']) {
    const { text } = await requestWebsite(route, { status: 404 });
    assert.match(visibleText(text), /This page is not here\./);
  }
});
