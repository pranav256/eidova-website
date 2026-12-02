import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { browserLaunchOptions, mcpFile } from './verification-config.mjs';
import AxeBuilder from '@axe-core/playwright';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const themes = JSON.parse(await readFile('src/catalog-themes.json', 'utf8'));
const { entries } = JSON.parse(await readFile('src/resource-catalog.json', 'utf8'));
const upstream = JSON.parse(await readFile(mcpFile('content/eidova/index.json'), 'utf8'));
const ids = list => list.map(entry => entry.kind + '/' + entry.id).sort();
const distinct = list => {
  const seen = new Set();
  return list.filter(entry => {
    const key = entry.previewFingerprint || entry.kind + '/' + entry.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
const browseEntries = distinct(entries);
const countText = (shown, list) => {
  const unique = distinct(list).length;
  return `Showing ${Math.min(shown, unique)} of ${unique} resources${unique < list.length ? ` \u00b7 ${list.length} source packages` : ''}`;
};
assert.deepEqual(ids(entries), ids(upstream.entries));
assert.equal(new Set(ids(entries)).size, 948);
assert.equal(browseEntries.length, 883, 'Only exact preview and companion asset copies share a browse row');
assert.equal(entries.filter(entry => entry.id.startsWith('recent-')).length, 165);
assert.ok(entries.every(entry => typeof entry.purpose === 'string' && entry.purpose.trim() && !/^Bundled\b/.test(entry.purpose)), 'Every resource explains its purpose instead of package provenance');
assert.deepEqual(entries.map(entry => entry.description), upstream.entries.map(entry => entry.description), 'Original package descriptions remain intact');
const designSystems = entries.filter(entry => entry.kind === 'design-systems');
assert.equal(designSystems.length, 152);
assert.equal(Object.keys(themes).length, 62, 'Only approved themes are selectable; original source packages remain available');
const metadata = await readFile('dist/resources/index.html', 'utf8');
assert.ok(metadata.includes('rel="canonical" href="https://eidova.vercel.app/resources"'));
assert.equal((metadata.match(/<li><a href="\/api\/resources\//g) || []).length, entries.length);
const output = '.work/resources';
await mkdir(output, { recursive: true });
const browser = await chromium.launch(browserLaunchOptions());
const errors = [];
let sharedResourceLink;
try {
  for (const width of [390, 1440, 1728]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/resources?mode=light', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual(await page.locator('.resource-list h2').allTextContents(), browseEntries.slice(0, 16).map(entry => entry.name));
    assert.equal(await page.locator('.result-count').textContent(), countText(16, entries));
    await page.getByRole('button', { name: 'Show more resources', exact: true }).click();
    assert.deepEqual(await page.locator('.resource-list h2').allTextContents(), browseEntries.slice(0, 32).map(entry => entry.name));
    assert.equal(await page.locator('.result-count').textContent(), countText(32, entries));
    await page.getByRole('button', { name: 'Show all resources', exact: true }).click();
    assert.deepEqual(await page.locator('.resource-list h2').allTextContents(), browseEntries.map(entry => entry.name));
    assert.deepEqual(await page.locator('.resource-list .resource-description').allTextContents(), browseEntries.map(entry => entry.purpose));
    assert.equal(await page.locator('.resource-list .resource-original-description').count(), entries.length, 'Full original descriptions remain in Details for every source package');
    assert.equal(await page.locator('.resource-list .resource-uri code').count(), entries.length, 'Every source package remains accessible in its row or source options');
    assert.equal(await page.locator('.resource-list .resource-links a[href*="page-theme="]').count(), 0, 'Palette changes are kept in Playground');
    assert.equal(await page.locator('.result-count').textContent(), countText(browseEntries.length, entries));
    assert.equal(await page.getByRole('button', { name: 'Show more resources', exact: true }).count(), 0);
    assert.equal(await page.locator('.site-header a[href^="/resources"]').first().getAttribute('aria-current'), 'page');
    const snapshot = async name => {
      await page.screenshot({ path: `${output}/${width}-${name}.png` });
    };
    await snapshot('directory');
    const search = page.getByRole('searchbox', { name: 'Search resources' });
    const historyLength = await page.evaluate(() => history.length);
    for (const kind of ['website-themes', 'design-systems', 'templates', 'plugins', 'skills', 'catalogs']) {
      await page.getByLabel('Resource type', { exact: true }).selectOption(kind);
      const packages = entries.filter(entry => kind === 'website-themes' ? entry.category === 'Website themes' : kind === 'templates' ? ['design-templates', 'templates'].includes(entry.kind) : entry.kind === kind);
      const expected = distinct(packages);
      assert.deepEqual(await page.locator('.resource-list h2').allTextContents(), expected.slice(0, 16).map(entry => entry.name));
      assert.equal(await page.locator('.result-count').textContent(), countText(16, packages));
      if (expected.length > 16) await page.getByRole('button', { name: 'Show all resources', exact: true }).click();
      assert.deepEqual(await page.locator('.resource-list h2').allTextContents(), expected.map(entry => entry.name));
    }
    await page.getByLabel('Resource type', { exact: true }).selectOption('all');
    await search.fill('blog-post');
    assert.equal(new URL(page.url()).searchParams.get('q'), 'blog-post');
    assert.equal(new URL(page.url()).searchParams.has('kind'), false);
    assert.equal(await page.evaluate(() => history.length), historyLength, 'Filtering does not add a history entry for each change');
    if (width === 1440) {
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await search.inputValue(), 'blog-post', 'A search survives refresh');
    }
    const blog = page.locator('.resource-list > li').filter({ has: page.getByRole('heading', { name: 'blog-post', exact: true }) });
    assert.equal(await blog.count(), 1);
    assert.equal(await page.locator('.resource-list').getByRole('heading', { name: 'Blog Post', exact: true }).count(), 0, 'The shared plugin preview is under the template row');
    await blog.locator('summary').click();
    const alternate = page.getByRole('button', { name: 'Read plugin design files', exact: true });
    await alternate.click();
    await page.locator('.resource-file-content').waitFor();
    assert.match(await page.locator('.resource-reader-heading p').textContent(), /Plugin design.*MIT/);
    const alternateDownload = await page.getByRole('link', { name: 'Download file', exact: true }).getAttribute('href');
    assert.equal(alternateDownload, '/api/resources/plugins/examples-blog-post/file?path=open-design.json');
    assert.equal((await page.request.get(origin + alternateDownload)).status(), 200);
    sharedResourceLink = await page.getByRole('link', { name: 'Open resource link', exact: true }).getAttribute('href');
    const resourceUrl = new URL(sharedResourceLink);
    assert.equal(resourceUrl.searchParams.get('q'), 'blog-post');
    assert.equal(resourceUrl.searchParams.get('resource-kind'), 'plugins');
    assert.equal(resourceUrl.searchParams.get('resource'), 'examples-blog-post');
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => { window.copiedResourceLink = value; } } }));
    await page.getByRole('button', { name: 'Copy resource link', exact: true }).click();
    assert.equal(await page.evaluate(() => window.copiedResourceLink), sharedResourceLink);
    await page.getByRole('button', { name: 'Close reader', exact: true }).click();
    assert.ok(await alternate.evaluate(node => node === document.activeElement));
    await page.getByLabel('Resource type', { exact: true }).selectOption('plugins');
    assert.equal(await page.locator('.resource-list').getByRole('heading', { name: 'Blog Post', exact: true }).count(), 1);
    await page.getByLabel('Resource type', { exact: true }).selectOption('all');
    await search.fill('clinical-case-report');
    assert.equal(await page.locator('.resource-list > li').count(), 2, 'Packages with unique companion examples stay separate');
    await search.fill('agentic');
    const matching = distinct(entries.filter(entry => `${entry.id} ${entry.name} ${entry.category} ${entry.purpose} ${entry.description}`.toLowerCase().includes('agentic')));
    assert.equal(await page.locator('.resource-list > li').count(), Math.min(16, matching.length));
    await search.fill('parchment');
    const purposeMatches = distinct(entries.filter(entry => `${entry.id} ${entry.name} ${entry.category} ${entry.purpose} ${entry.description}`.toLowerCase().includes('parchment')));
    assert.deepEqual(await page.locator('.resource-list h2').allTextContents(), purposeMatches.slice(0, 16).map(entry => entry.name), 'Purpose descriptions are searchable');
    await search.fill('no-such-resource-zzzzzzzz');
    await page.getByRole('heading', { name: 'No matching resources.' }).waitFor();
    assert.deepEqual((await new AxeBuilder({ page }).analyze()).violations, []);
    await page.getByRole('button', { name: 'Clear resource filters' }).click();
    assert.ok(await search.evaluate(node => node === document.activeElement));
    assert.equal(await page.locator('.resource-list > li').count(), 16);
    assert.equal(new URL(page.url()).searchParams.has('q'), false);
    assert.equal(new URL(page.url()).searchParams.has('kind'), false);
    assert.equal(new URL(page.url()).searchParams.get('mode'), 'light');
    await search.fill('agentic');
    const first = page.locator('.resource-list > li').first();
    const firstName = await first.getByRole('heading', { level: 2 }).textContent();
    const firstEntry = entries.find(entry => entry.name === firstName);
    assert.ok(firstEntry, `The displayed ${firstName} resource has a catalog entry.`);
    const endpoint = `/api/resources/${firstEntry.kind}/${firstEntry.id}`;
    let failManifest = true;
    await page.route('**' + endpoint, route => failManifest ? route.fulfill({ status: 503, body: 'Unavailable' }) : route.continue());
    const read = first.getByRole('button', { name: 'Read files', exact: true });
    await read.click();
    await page.getByText('Resource files could not load.', { exact: true }).waitFor();
    failManifest = false;
    await page.getByRole('button', { name: 'Retry loading files' }).click();
    await page.locator('.resource-file-content').waitFor();
    assert.match(await page.locator('.resource-file-content').textContent(), /Agentic/i);
    const download = await page.request.get(origin + endpoint + '/file?path=' + encodeURIComponent(firstEntry.entrypoint));
    assert.equal(download.status(), 200);
    assert.ok(download.headers()['content-type'].startsWith('application/octet-stream'));
    await snapshot('reader');
    await page.getByRole('button', { name: 'Preview design', exact: true }).last().click();
    const frame = page.locator('.resource-file-preview');
    await frame.waitFor();
    await page.frameLocator('.resource-file-preview').locator('body').waitFor();
    await page.locator('.resource-file-preview[data-preview-loaded="true"]').waitFor();
    assert.equal(await frame.getAttribute('sandbox'), 'allow-scripts');
    await snapshot('preview');
    assert.deepEqual((await new AxeBuilder({ page }).exclude('iframe').analyze()).violations, []);
    await page.getByRole('button', { name: 'Close reader' }).press('Escape');
    assert.equal(await page.locator('dialog[open]').count(), 0);
    assert.ok(await read.evaluate(node => node === document.activeElement));
    assert.equal(await search.inputValue(), 'agentic');
    await context.close();
  }
  const recovery = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  recovery.on('pageerror', error => errors.push(error.message));
  await recovery.clock.install();
  const previewEntry = entries.find(entry => entry.preview?.type === 'html');
  const previewManifest = upstream.entries.find(entry => entry.kind === previewEntry.kind && entry.id === previewEntry.id);
  const previewEndpoint = `/api/resources/${previewEntry.kind}/${previewEntry.id}`;
  let previewResponse = 'http-error';
  await recovery.route('**' + previewEndpoint, route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(previewManifest) }));
  await recovery.route('**' + previewEndpoint + '/preview?*', route => {
    const head = route.request().method() === 'HEAD';
    return route.fulfill({
      status: head || previewResponse !== 'http-error' ? 200 : 503,
      headers: { 'content-type': 'text/html', 'content-security-policy': 'sandbox allow-scripts' },
      body: head ? '' : '<!doctype html><html><body><p>Preview response</p>' + (previewResponse === 'ready' ? '<script>addEventListener("DOMContentLoaded",()=>parent.postMessage({type:"eidova-preview-ready"},"*"));</script>' : '') + '</body></html>',
    });
  });
  const failedPreview = recovery.waitForResponse(response => response.url().includes(previewEndpoint + '/preview?') && response.request().method() === 'GET');
  await recovery.goto(origin + `/resources?resource=${previewEntry.id}&resource-kind=${previewEntry.kind}&view=preview`, { waitUntil: 'networkidle' });
  assert.equal((await failedPreview).status(), 503, 'A successful HEAD does not hide a failed preview GET');
  await recovery.frameLocator('.resource-file-preview').locator('body').waitFor();
  await recovery.evaluate(() => window.postMessage({ type: 'eidova-preview-ready' }, '*'));
  await recovery.clock.runFor(1);
  assert.equal(await recovery.locator('.resource-file-preview').getAttribute('data-preview-loaded'), null, 'Messages from another source cannot mark the preview ready');
  for (const failure of ['http-error', 'silent']) {
    if (failure === 'silent') {
      previewResponse = 'silent';
      await recovery.getByRole('button', { name: 'Retry preview', exact: true }).click();
      await recovery.frameLocator('.resource-file-preview').locator('body').waitFor();
    }
    await recovery.clock.fastForward(15001);
    await recovery.getByText('This preview could not load. You can still read or download the original files.', { exact: true }).waitFor();
    assert.equal(await recovery.locator('.resource-file-preview').count(), 0, failure + ': an unacknowledged preview enters the existing retry state');
  }
  previewResponse = 'ready';
  await recovery.getByRole('button', { name: 'Retry preview', exact: true }).click();
  await recovery.locator('.resource-file-preview[data-preview-loaded="true"]').waitFor();
  assert.equal(await recovery.getByText('Loading preview…', { exact: true }).count(), 0, 'The matching preview acknowledgement completes loading');
  await recovery.clock.fastForward(15001);
  assert.equal(await recovery.getByRole('button', { name: 'Retry preview', exact: true }).count(), 0, 'A successful acknowledgement clears the ready timeout');
  await recovery.close();
  const linked = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await linked.goto(sharedResourceLink, { waitUntil: 'networkidle' });
  await linked.getByRole('dialog', { name: 'Blog Post files', exact: true }).waitFor();
  assert.equal(await linked.getByRole('searchbox', { name: 'Search resources', exact: true }).inputValue(), 'blog-post');
  await linked.getByRole('button', { name: 'Close reader', exact: true }).click();
  assert.equal(new URL(linked.url()).searchParams.has('resource-kind'), false);
  assert.equal(new URL(linked.url()).searchParams.get('q'), 'blog-post');
  await linked.goto(origin + '/resources?kind=design-systems&resource=bmw&mode=dark', { waitUntil: 'networkidle' });
  await linked.getByRole('dialog', { name: 'BMW files', exact: true }).waitFor();
  assert.equal(await linked.locator('.resource-list > li').count(), 16, 'A deep-linked reader opens without expanding the resource list');
  assert.equal(await linked.getByRole('dialog').getByRole('link', { name: /palette to page/i }).count(), 0, 'Palette changes are kept in Playground');
  assert.equal(await linked.locator('.resource-list').getByRole('link', { name: /palette/i }).count(), 0, 'Resource rows do not offer a second palette chooser');
  await linked.getByRole('button', { name: 'Close reader', exact: true }).click();
  assert.equal(new URL(linked.url()).searchParams.has('resource'), false);
  assert.ok(await linked.getByRole('searchbox', { name: 'Search resources', exact: true }).evaluate(node => node === document.activeElement));
  await linked.goto(origin + '/resources?kind=design-systems&resource=apple&mode=dark', { waitUntil: 'networkidle' });
  await linked.getByRole('dialog', { name: 'Apple files', exact: true }).waitFor();
  assert.equal(await linked.getByRole('dialog').getByRole('link', { name: /palette to page/i }).count(), 0);
  await linked.close();
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ resources: entries.length, browseRows: browseEntries.length, duplicateGrouping: 'pass', alternatePackages: 'pass', widths: [390, 1440, 1728], sourceEquality: 'pass', metadataAndNoScript: 'pass', progressiveDisclosure: 'pass', allFilters: 'pass', searchReset: 'pass', readerRetryAndDownload: 'pass', isolatedPreview: 'pass', previewFailureRecovery: 'pass', focusReturn: 'pass', errors }));
} finally { await browser.close(); }
