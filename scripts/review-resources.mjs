import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { browserLaunchOptions } from './verification-config.mjs';
import { requireNextProduction, elements, visibleText } from './overhaul-public-contracts.mjs';
import { prepareLazyImages, assertImagesDecoded } from './overhaul-image-readiness.mjs';
import { resourcesPreflight, assertResourceBytes, assertOpaquePreview } from './resources-gate-contract.mjs';

const origin = new URL(process.env.REVIEW_URL || 'http://127.0.0.1:5512').origin;
const fixtures = process.argv.includes('--fixtures');
// Reject inactive/development/mixed builds before catalog work or importing the browser runtime.
const { html, ...identity } = await resourcesPreflight(origin);
const { entries } = JSON.parse(await readFile(new URL('../src/resource-catalog.json', import.meta.url), 'utf8'));
const key = entry => `${entry.kind}/${entry.id}`;
assert.equal(new Set(entries.map(key)).size, entries.length);
assert.ok(entries.every(entry => entry.purpose?.trim() && !/^Bundled\b/.test(entry.purpose)));
const matchesKind = (entry, kind) => kind === 'all' || (kind === 'theme-candidates' ? entry.origin === 'theme-lab-draft'
  : kind === 'published-themes' ? ['Website themes', 'Draft website themes'].includes(entry.category) && entry.origin !== 'theme-lab-draft'
  : kind === 'website-themes' ? ['Website themes', 'Draft website themes'].includes(entry.category)
  : kind === 'templates' ? ['design-templates', 'templates'].includes(entry.kind) : entry.kind === kind);
function groups(query = '', kind = 'all') {
  const terms = query.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [], result = new Map();
  for (const entry of entries) {
    if (!matchesKind(entry, kind) || !terms.every(term => `${entry.id} ${entry.name} ${entry.category} ${entry.purpose} ${entry.description}`.toLowerCase().includes(term))) continue;
    const id = entry.previewFingerprint || key(entry);
    if (result.has(id)) result.get(id).push(entry); else result.set(id, [entry]);
  }
  return [...result.values()];
}
const browse = groups();
assert.match(visibleText(html), /Resources/);
assert.ok(elements(html, 'a').some(link => link.href?.startsWith('/api/resources/')), 'Initial native HTML exposes source downloads without JavaScript.');
const candidateOnly = process.argv.includes('--candidates-only');
const selected = entries.find(entry => (!candidateOnly || entry.origin === 'theme-lab-draft') && entry.preview?.type === 'html');
assert.ok(selected, 'Need an actual HTML resource for source/preview coverage.');
const endpoint = `/api/resources/${encodeURIComponent(selected.kind)}/${encodeURIComponent(selected.id)}`;
async function json(path) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, `Live resource metadata: ${path}`);
  assert.match(response.headers.get('content-type') || '', /application\/json/i);
  return response.json();
}
const discovery = await json(`/api/resources?query=${encodeURIComponent(selected.id)}&kind=${encodeURIComponent(selected.kind)}&offset=0`);
assert.ok(Array.isArray(discovery.matches) && discovery.matches.length <= 20 && discovery.matches.some(entry => key(entry) === key(selected)), 'Bounded live discovery must include selected package.');
const catalogPage = await json('/api/resources?offset=0');
assert.equal(catalogPage.total, entries.length, 'Native directory and live backend expose the same package inventory.');
assert.ok(Array.isArray(catalogPage.matches) && catalogPage.matches.length <= 20);
for (const item of catalogPage.matches) {
  const local = entries.find(entry => key(entry) === key(item));
  assert.ok(local, `Live metadata has an unknown source package: ${key(item)}`);
  assert.equal(item.entrypoint, local.entrypoint); assert.equal(item.fileCount, local.fileCount);
}
const manifest = await json(endpoint);
assert.equal(key(manifest), key(selected));
assert.ok(Array.isArray(manifest.files) && manifest.files.length > 0 && manifest.files.length <= 500);
assert.equal(manifest.entrypoint, selected.entrypoint);
assert.equal(manifest.preview?.path, selected.preview.path, 'Directory and live source metadata select the same preview.');
const source = manifest.files.find(file => file.path === selected.entrypoint);
assert.ok(source && !source.binary, 'Source entrypoint must be readable text.');
const sourcePath = endpoint + '/file?path=' + encodeURIComponent(source.path);
const sourceResponse = await fetch(new URL(sourcePath, origin), { signal: AbortSignal.timeout(15000) });
assert.equal(sourceResponse.status, 200);
assert.match(sourceResponse.headers.get('content-type') || '', /^application\/octet-stream/);
const sourceBytes = Buffer.from(await sourceResponse.arrayBuffer());
assertResourceBytes(sourceBytes, source);
const previewPath = endpoint + '/preview?path=' + encodeURIComponent(selected.preview.path);
assertOpaquePreview(await fetch(new URL(previewPath, origin), { signal: AbortSignal.timeout(15000) }));
const output = resolve(process.env.RESOURCES_EVIDENCE_DIR || '.work/resources');
await mkdir(output, { recursive: true });
const receipt = { identity, origin, fixtures, selected: key(selected), source: { path: source.path, bytes: source.bytes, sha256: source.sha256 },
  totalPackages: entries.length, groupedRows: browse.length, metadata: 'native live HTML', widths: [390, 1440, 1728], modes: ['light', 'dark'], cases: [], errors: [], serviceWorkers: [], status: 'running' };
if (process.argv.includes('--catalog-only')) {
  receipt.status = 'passed';
  receipt.finalIdentity = await requireNextProduction({ origin, expectedBuildId: identity.buildId });
  await writeFile(resolve(output, 'receipt.json'), JSON.stringify(receipt, null, 2));
  console.log(JSON.stringify({ ...receipt, browser: 'not launched; HTTP-only preflight' }));
} else {
  const { chromium, expect } = await import('@playwright/test');
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  const browser = await chromium.launch(browserLaunchOptions());
  receipt.browser = browser.version();
  function recordPageErrors(page) {
    page.on('pageerror', error => receipt.errors.push({ name: error.name, message: error.message, stack: error.stack, url: page.url() }));
  }
  async function assertNoServiceWorkers(page, phase) {
    const state = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return { supported: false };
      const container = navigator.serviceWorker;
      return { supported: true, controlled: container.controller !== null, registrations: (await container.getRegistrations()).length };
    });
    receipt.serviceWorkers.push({ phase, url: page.url(), ...state });
    assert.equal(state.supported, true, 'Service-worker API must be observable on the top-level localhost document.');
    assert.equal(state.controlled, false, 'Top-level document must not be controlled by a service worker.');
    assert.equal(state.registrations, 0, 'Fresh context must have no service-worker registrations.');
  }
  async function shot(page, name) {
    await prepareLazyImages(page); await assertImagesDecoded(page);
    await page.screenshot({ path: resolve(output, name + '.png') });
  }
  async function results(page, expected, limit = 16, offset = 0) {
    const visible = expected.slice(offset, offset + limit);
    await expect(page.locator('.resource-list > li h2')).toHaveText(visible.map(packages => packages[0].name));
    const packages = expected.reduce((sum, group) => sum + group.length, 0);
    const range = limit === 48 && expected.length > limit ? `${offset + 1}–${offset + visible.length}` : visible.length;
    await expect(page.locator('.result-count')).toHaveText(`Showing ${range} of ${expected.length} resources${packages > expected.length ? ` · ${packages} source packages` : ''}`);
    assert.equal(await page.locator('.resource-original-description').count(), visible.length);
    assert.equal(await page.locator('.resource-source-options > div').count(), visible.flat().length - visible.length, 'Every alternate source remains available.');
    assert.equal(await page.locator('.resource-uri code').count(), visible.length);
  }
  async function submit(page, query, kind = 'all') {
    await page.getByRole('searchbox', { name: 'Search resources', exact: true }).fill(query);
    await page.getByRole('combobox', { name: 'Resource type', exact: true }).selectOption(kind);
    await Promise.all([
      page.waitForURL(url => url.pathname === '/resources' && (url.searchParams.get('q') || '') === query
        && (url.searchParams.get('kind') || 'all') === kind && !url.searchParams.has('limit'), { waitUntil: 'domcontentloaded' }),
      page.getByRole('button', { name: 'Search resources', exact: true }).click(),
    ]);
    await expect(page.getByRole('searchbox', { name: 'Search resources', exact: true })).toHaveValue(query);
    await expect(page.getByRole('combobox', { name: 'Resource type', exact: true })).toHaveValue(kind);
    await results(page, groups(query, kind));
  }
  async function assertConnectContrast(page) {
    const connect = page.locator('.site-theme-frame .connect-link');
    const measure = async state => {
      const result = await connect.evaluate(node => {
        const style = getComputedStyle(node);
        // The outlined link shows the theme surface through transparent header layers.
        let backgroundColor, backgroundImage = 'none', opacity = '1';
        for (let layer = node; layer; layer = layer.parentElement) {
          const paint = getComputedStyle(layer);
          if (paint.opacity !== '1') opacity = paint.opacity;
          if (backgroundColor) continue;
          if (paint.backgroundImage !== 'none') backgroundImage = paint.backgroundImage;
          if (!/^rgba\(.+, 0\)$/.test(paint.backgroundColor)) backgroundColor = paint.backgroundColor;
        }
        const rgb = value => {
          const parts = value?.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
          if (!parts) throw new Error(`Expected opaque computed color, got ${value}`);
          return parts.slice(1).map(channel => {
            const linear = channel / 255;
            return linear <= .04045 ? linear / 12.92 : ((linear + .055) / 1.055) ** 2.4;
          });
        };
        const luminance = color => { const [r, g, b] = rgb(color); return .2126 * r + .7152 * g + .0722 * b; };
        const foreground = luminance(style.color), background = luminance(backgroundColor);
        return { color: style.color, background: backgroundColor, backgroundImage,
          opacity, fontSize: style.fontSize, contrast: (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05) };
      });
      assert.equal(result.backgroundImage, 'none', `${state}: Connect must not depend on a background image for legibility.`);
      assert.equal(result.opacity, '1', `${state}: Connect foreground must remain fully opaque.`);
      assert.ok(Number.parseFloat(result.fontSize) < 24, `${state}: verify the ordinary-text threshold.`);
      assert.ok(result.contrast >= 4.5, `${state}: Connect contrast ${result.contrast.toFixed(2)}:1 (${result.color} on ${result.background}).`);
      return { state, ...result };
    };
    if (await page.evaluate(() => innerWidth < 900)) return { visible: false, note: 'Connect action is intentionally hidden at the mobile breakpoint.' };
    await expect(connect).toBeVisible();
    const states = [await measure('normal')];
    await connect.hover(); states.push(await measure('hover'));
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    let focused = false;
    for (let attempt = 0; attempt < 24; attempt++) {
      await page.keyboard.press('Tab');
      if (await connect.evaluate(node => node === document.activeElement)) { focused = true; break; }
    }
    assert.ok(focused, 'The Connect link remains reachable in the keyboard tab order.');
    assert.ok(await connect.evaluate(node => node.matches(':focus-visible:not(:hover)')), 'Keyboard focus must be measured without hover.');
    states.push(await measure('keyboard-focus'));
    return { visible: true, states };
  }
  try {
    for (const width of receipt.widths) for (const mode of receipt.modes) {
      const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce', colorScheme: mode, acceptDownloads: true });
      const chronology = []; let page;
      try {
        page = await context.newPage(); const resourceRequests = [];
        const record = event => { chronology.push({ at: new Date().toISOString(), ...event }); if (chronology.length > 200) chronology.shift(); };
        page.on('framenavigated', frame => { if (frame === page.mainFrame()) record({ event: 'navigation', url: frame.url() }); });
        page.on('request', request => { if (request.isNavigationRequest()) record({ event: 'request', url: request.url(), method: request.method() }); });
        page.on('response', response => { if (response.request().isNavigationRequest()) record({ event: 'response', url: response.url(), status: response.status() }); });
        page.on('requestfailed', request => record({ event: 'requestfailed', url: request.url(), failure: request.failure() }));
        recordPageErrors(page);
        page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/resources/')) resourceRequests.push(request.url()); });
        await page.goto(`${origin}/resources?mode=${mode}`, { waitUntil: 'networkidle' });
        if (width === 1440) receipt.connectContrast ??= {};
        if (width === 1440) receipt.connectContrast[mode] = await assertConnectContrast(page);
        await results(page, browse);
        assert.equal(resourceRequests.length, 0, 'Initial directory must not download every manifest/source/preview.');
        assert.equal(await page.locator('.site-theme-frame').getAttribute('data-appearance'), mode);
        await page.getByRole('link', { name: 'Show more resources', exact: true }).click();
        await results(page, browse, 32);
        await page.goBack(); await results(page, browse);
        await page.goForward(); await results(page, browse, 32);
        await page.getByRole('link', { name: /^Show all \d+ resources in pages$/ }).click();
        await results(page, browse, 48);
        await page.getByRole('link', { name: 'Next page', exact: true }).first().click();
        await results(page, browse, 48, 48);
        assert.equal(new URL(page.url()).searchParams.get('mode'), mode);
        assert.equal(await page.locator('.resource-list a[href*="page-theme="]').count(), 0);
        await shot(page, `${width}-${mode}-directory`);
        const resourceType = page.getByRole('combobox', { name: 'Resource type', exact: true });
        await expect(resourceType).toBeVisible();
        const types = await resourceType.locator('option').evaluateAll(options => options.map(option => option.value));
        assert.ok(types.length > 1 && types.includes('all') && types.includes(selected.kind), 'Resource type coverage must not silently run zero iterations.');
        assert.equal(new Set(types).size, types.length); receipt.resourceTypes = types;
        for (const kind of types) await submit(page, '', kind);
        await submit(page, 'parchment');
        await submit(page, 'agentic');
        await page.goBack();
        await expect(page.getByRole('searchbox', { name: 'Search resources' })).toHaveValue('parchment');
        await results(page, groups('parchment'));
        await page.goForward(); await results(page, groups('agentic'));
        await page.reload({ waitUntil: 'networkidle' });
        await expect(page.getByRole('searchbox', { name: 'Search resources' })).toHaveValue('agentic');
        await results(page, groups('agentic'));
        await submit(page, 'no-such-resource-zzzzzzzz');
        await expect(page.getByRole('heading', { name: 'No matching resources.' })).toBeVisible();
        assert.deepEqual((await new AxeBuilder({ page }).analyze()).violations, []);
        await page.getByRole('link', { name: 'Clear resource filters', exact: true }).click();
        await results(page, browse);
        await submit(page, selected.id);
        const row = page.locator('.resource-list > li').filter({ has: page.getByRole('heading', { name: selected.name, exact: true }) });
        await row.locator('summary').click();
        const read = row.getByRole('button', { name: 'Read files', exact: true }).first();
        if (fixtures) {
          let fail = true;
          await page.route('**' + endpoint, route => fail ? route.fulfill({ status: 503, body: 'Intentional resources gate failure fixture' }) : route.continue());
          await read.click();
          await expect(page.getByText('Resource files could not load.', { exact: true })).toBeVisible();
          fail = false;
          await page.getByRole('button', { name: 'Retry loading files', exact: true }).click();
        } else await read.click();
        const dialog = page.getByRole('dialog', { name: selected.name + ' files', exact: true });
        await expect(dialog.locator('.resource-file-content')).toHaveText(sourceBytes.toString('utf8'));
        assert.equal(await dialog.locator('.resource-file-content').textContent(), sourceBytes.toString('utf8'), 'Reader source text is exact, not whitespace-normalized.');
        for (let stop = 0; stop < 6; stop++) {
          await page.keyboard.press('Tab');
          assert.ok(await dialog.evaluate(element => element.contains(document.activeElement)), 'Keyboard stays within the native modal.');
        }
        await expect(dialog.getByLabel('File', { exact: true })).toHaveValue(selected.entrypoint);
        const downloadLink = dialog.getByRole('link', { name: 'Download file', exact: true });
        const pendingDownload = page.waitForEvent('download'); await downloadLink.click();
        const download = await pendingDownload;
        assert.equal(await download.failure(), null); assertResourceBytes(await readFile(await download.path()), source);
        const sharedLink = await dialog.getByRole('link', { name: 'Open resource link', exact: true }).getAttribute('href');
        const shared = new URL(sharedLink); assert.equal(shared.searchParams.get('resource'), selected.id); assert.equal(shared.searchParams.get('resource-kind'), selected.kind);
        await context.setOffline(true);
        try {
          await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('Clipboard disabled for manual-copy check'); } } }));
          await dialog.getByRole('button', { name: 'Copy agent prompt', exact: true }).click();
          await expect(dialog.getByText('Select the text and copy it manually.', { exact: true })).toBeVisible();
          await dialog.getByRole('button', { name: 'Copy resource link', exact: true }).click();
          assert.equal(await dialog.getByText('Select the text and copy it manually.', { exact: true }).count(), 2);
          await dialog.getByText('Agent instructions', { exact: true }).click();
          const prompt = dialog.getByRole('textbox', { name: 'Resource agent prompt', exact: true });
          assert.ok((await prompt.inputValue()).includes(`design://eidova/${key(selected)}`));
          await prompt.focus();
          assert.ok(await prompt.evaluate(element => element.selectionStart === 0 && element.selectionEnd === element.value.length), 'Offline agent prompt is fully selected for manual copy.');
          assert.equal(await dialog.getByRole('link', { name: 'Open resource link', exact: true }).getAttribute('href'), sharedLink);
          await expect(dialog.locator('.resource-file-content')).toHaveText(sourceBytes.toString('utf8'));
        } finally { await context.setOffline(false); }
        await assertNoServiceWorkers(page, `${width}-${mode}-before-preview`);
        await dialog.getByRole('button', { name: 'Preview design', exact: true }).click();
        const frame = dialog.locator('.resource-file-preview');
        await expect(frame).toHaveAttribute('data-preview-loaded', 'true', { timeout: 30000 });
        assert.equal(await frame.getAttribute('sandbox'), 'allow-scripts allow-forms');
        assert.equal(await page.frameLocator('.resource-file-preview').locator('body').evaluate(() => window.origin), 'null');
        await assertNoServiceWorkers(page, `${width}-${mode}-after-preview`);
        await shot(page, `${width}-${mode}-preview`);
        assert.deepEqual((await new AxeBuilder({ page }).exclude('iframe').analyze()).violations, []);
        await page.frameLocator('.resource-file-preview').locator('body').press('Escape');
        await expect(dialog).toHaveCount(0);
        assert.ok(await read.evaluate(element => element === document.activeElement));
        await read.click(); await expect(dialog).toBeVisible();
        await dialog.getByRole('button', { name: 'Close reader', exact: true }).press('Escape');
        await expect(dialog).toHaveCount(0); assert.ok(await read.evaluate(element => element === document.activeElement));
        await page.goto(sharedLink, { waitUntil: 'networkidle' });
        await expect(page.getByRole('dialog')).toBeVisible();
        await expect(page.locator('.resource-file-content')).toHaveText(sourceBytes.toString('utf8'));
        await page.getByRole('button', { name: 'Close reader', exact: true }).click();
        assert.equal(new URL(page.url()).searchParams.has('resource'), false);
        assert.equal(new URL(page.url()).searchParams.get('q'), selected.id);
        await expect(page.getByRole('searchbox', { name: 'Search resources', exact: true })).toBeFocused();
        await page.goto(`${origin}/resources?kind=design-systems&resource=${encodeURIComponent(selected.id)}&resource-kind=${encodeURIComponent(selected.kind)}&mode=${mode}`, { waitUntil: 'networkidle' });
        await expect(page.getByRole('dialog', { name: selected.name + ' files' })).toBeVisible();
        assert.ok(await page.locator('.resource-list > li').count() <= 16, 'Deep link does not expand directory.');
        await page.getByRole('button', { name: 'Close reader', exact: true }).click();
        await expect(page.getByRole('searchbox', { name: 'Search resources', exact: true })).toBeFocused();
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        receipt.cases.push({ width, mode, source: 'live manifest digest and download bytes', fixtures });
      } catch (error) {
        const diagnostic = { width, mode, url: page?.url(), chronology, failure: error.message, captureErrors: [] };
        if (page) {
          for (const [name, capture] of [
            ['html', () => page.content().then(html => writeFile(resolve(output, `${width}-${mode}-failure.html`), html))],
            ['screenshot', () => page.screenshot({ path: resolve(output, `${width}-${mode}-failure.png`) })],
            ['dom', async () => { diagnostic.dom = await page.evaluate(() => ({ url: location.href, readyState: document.readyState, dpr: devicePixelRatio,
              form: document.querySelector('.migration-filters')?.outerHTML, result: document.querySelector('.result-count')?.textContent,
              controls: [...document.querySelectorAll('.migration-filters input, .migration-filters select')].map(element => ({ id: element.id, name: element.name, value: element.value })) })); }],
          ]) { try { await capture(); } catch (captureError) { diagnostic.captureErrors.push({ name, error: captureError.message }); } }
        }
        receipt.failureContext = diagnostic;
        await writeFile(resolve(output, `${width}-${mode}-failure.json`), JSON.stringify(diagnostic, null, 2)).catch(saveError => { diagnostic.captureErrors.push({ name: 'json', error: saveError.message }); });
        throw error;
      } finally { await context.close(); }
    }
    // Retain alternate packages with a shared preview, without opening every source manifest.
    const sharedGroup = browse.find(group => group.length > 1);
    assert.ok(sharedGroup, 'Grouped source-option coverage requires a shared-preview group.');
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    try {
      const page = await context.newPage(), alternate = sharedGroup[1];
      recordPageErrors(page);
      await page.goto(`${origin}/resources?limit=all`, { waitUntil: 'networkidle' });
      let sharedPage;
      for (let offset = 0; offset < browse.length; offset += 48) {
        if (offset) await page.getByRole('link', { name: 'Next page', exact: true }).first().click();
        await results(page, browse, 48, offset);
        if (browse.slice(offset, offset + 48).includes(sharedGroup)) sharedPage = page.url();
      }
      await expect(page.getByRole('link', { name: 'Next page', exact: true })).toHaveCount(0);
      assert.ok(sharedPage);
      await page.goto(sharedPage, { waitUntil: 'networkidle' });
      await assertNoServiceWorkers(page, 'alternate-before-reader');
      const row = page.locator('.resource-list > li').filter({ has: page.getByRole('heading', { name: sharedGroup[0].name, exact: true }) });
      await row.locator('summary').click();
      assert.equal(await row.locator('.resource-source-options > div').count(), sharedGroup.length - 1);
      await row.locator('.resource-source-options').getByRole('button', { name: 'Read files', exact: true }).first().click();
      const actual = await json(`/api/resources/${key(alternate)}`), file = actual.files.find(file => file.path === alternate.entrypoint);
      await expect(page.getByRole('dialog', { name: alternate.name + ' files' })).toBeVisible();
      const response = await fetch(new URL(`/api/resources/${key(alternate)}/file?path=${encodeURIComponent(file.path)}`, origin));
      assert.equal(response.status, 200); const bytes = Buffer.from(await response.arrayBuffer()); assertResourceBytes(bytes, file);
      await expect(page.locator('.resource-file-content')).toHaveText(bytes.toString('utf8'));
      await assertNoServiceWorkers(page, 'alternate-after-reader');
    } finally { await context.close(); }
    if (fixtures) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
      try {
        const page = await context.newPage();
        recordPageErrors(page);
        let failFile = true;
        await page.route('**' + endpoint + '/file?*', route => failFile ? route.fulfill({ status: 503, body: 'Intentional file failure' }) : route.continue());
        const deepLink = `${origin}/resources?resource=${encodeURIComponent(selected.id)}&resource-kind=${encodeURIComponent(selected.kind)}`;
        await page.goto(deepLink, { waitUntil: 'networkidle' });
        await expect(page.getByText('This file could not load. Your selection is kept.', { exact: true })).toBeVisible();
        failFile = false;
        await page.getByRole('button', { name: 'Retry loading file', exact: true }).click();
        await expect(page.locator('.resource-file-content')).toHaveText(sourceBytes.toString('utf8'));
        await page.getByRole('button', { name: 'Close reader', exact: true }).click();
        await assertNoServiceWorkers(page, 'fixtures-before-preview');
        await page.clock.install();
        let previewResponse = 'http-error';
        await page.route('**' + endpoint + '/preview?*', route => route.fulfill({
          status: route.request().method() === 'HEAD' || previewResponse !== 'http-error' ? 200 : 503,
          headers: { 'content-type': 'text/html', 'content-security-policy': "sandbox allow-scripts allow-forms; connect-src 'none'" },
          body: route.request().method() === 'HEAD' ? '' : '<!doctype html><html><body><p>Intentional preview fixture</p>' + (previewResponse === 'ready' ? '<script>addEventListener("DOMContentLoaded",()=>parent.postMessage({type:"eidova-preview-ready"},"*"))</script>' : '') + '</body></html>',
        }));
        const failedGet = page.waitForResponse(response => response.url().includes(endpoint + '/preview?') && response.request().method() === 'GET');
        await page.goto(deepLink + '&view=preview', { waitUntil: 'networkidle' });
        assert.equal((await failedGet).status(), 503, 'Successful preview HEAD cannot hide failed GET.');
        await page.frameLocator('.resource-file-preview').locator('body').waitFor();
        await page.evaluate(() => window.postMessage({ type: 'eidova-preview-ready' }, '*'));
        await page.clock.runFor(1);
        assert.equal(await page.locator('.resource-file-preview').getAttribute('data-preview-loaded'), null, 'Unrelated source cannot acknowledge preview readiness.');
        for (const failure of ['http-error', 'silent']) {
          if (failure === 'silent') {
            previewResponse = 'silent';
            await page.getByRole('button', { name: 'Retry preview', exact: true }).click();
            await page.frameLocator('.resource-file-preview').locator('body').waitFor();
          }
          await page.clock.fastForward(15001);
          await expect(page.getByText('This preview could not load. Reading or downloading these retained files also requires the MCP service.', { exact: true })).toBeVisible();
          assert.equal(await page.locator('.resource-file-preview').count(), 0, `${failure}: unacknowledged preview enters retry state.`);
        }
        previewResponse = 'ready';
        await page.getByRole('button', { name: 'Retry preview', exact: true }).click();
        await expect(page.locator('.resource-file-preview')).toHaveAttribute('data-preview-loaded', 'true');
        await page.clock.fastForward(15001);
        await expect(page.getByRole('button', { name: 'Retry preview', exact: true })).toHaveCount(0);
        await assertNoServiceWorkers(page, 'fixtures-after-preview');
        receipt.fixtureRecovery = 'manifest/file retries, failed GET after successful HEAD, silent timeout, spoof rejection, matching acknowledgement and cleared timer';
      } finally { await context.close(); }
    }
    assert.deepEqual(receipt.errors, []);
    receipt.status = 'passed';
  } catch (error) {
    receipt.status = 'failed'; receipt.failure = error.message;
    throw error;
  } finally {
    await browser.close();
    try { receipt.finalIdentity = await requireNextProduction({ origin, expectedBuildId: identity.buildId }); }
    catch (error) { receipt.status = 'failed'; receipt.currencyFailure = error.message; process.exitCode = 1; }
    await writeFile(resolve(output, 'receipt.json'), JSON.stringify(receipt, null, 2));
  }
  console.log(JSON.stringify({ output, ...receipt, fixturesQualification: fixtures ? 'Intentional failure/recovery fixtures exercised separately; source/download and initial preview preflight use live backend.' : 'No API interception; live endpoints throughout.' }));
}
