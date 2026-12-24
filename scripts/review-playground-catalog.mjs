import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { browserLaunchOptions, mcpFile } from './verification-config.mjs';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const output = '.work/playground-catalog';
const { entries } = JSON.parse(await readFile('src/resource-catalog.json', 'utf8'));
const palettes = JSON.parse(await readFile('src/catalog-themes.json', 'utf8'));
const upstream = JSON.parse(await readFile(mcpFile('content/eidova/index.json'), 'utf8'));
const websites = entries.filter(entry => ['Website themes', 'Draft website themes'].includes(entry.category));
const identity = entry => entry.kind + '/' + entry.id;
const manifests = new Map(upstream.entries.map(entry => [identity(entry), entry]));
const authored = websites.find(entry => entry.origin === 'theme-lab-draft');
const reference = websites.find(entry => entry.origin !== 'theme-lab-draft');
assert.equal(websites.length, 391);
assert.equal(new Set(websites.map(identity)).size, websites.length);
assert.equal(Object.keys(palettes).length, 61);
assert.ok(authored && reference);
for (const entry of websites) {
  assert.ok(manifests.has(identity(entry)), identity(entry) + ': original source exists');
  assert.equal(entry.preview?.type, 'html');
  assert.ok(entry.preview.path);
}

await mkdir(output, { recursive: true });
const browser = await chromium.launch(browserLaunchOptions());
const errors = [], views = [], checkedSources = [];
const picker = page => page.getByRole('dialog', { name: 'Choose a theme', exact: true });
const search = page => page.getByRole('searchbox', { name: 'Search page themes', exact: true });
const originalFrame = page => page.locator('.pg-original-preview .resource-file-preview');

async function openChooser(page) {
  await page.locator('.theme-picker-trigger').click();
  await picker(page).waitFor();
  assert.ok(await search(page).evaluate(node => node === document.activeElement));
}

async function chooseWebsite(page, entry) {
  await openChooser(page);
  await search(page).fill(entry.id);
  await expect(picker(page).locator('.theme-website-choice')).toHaveCount(1);
  await picker(page).getByRole('button', { name: 'Preview website theme: ' + entry.name, exact: true }).press('Enter');
  await expect(page.locator('.theme-picker-trigger')).toBeFocused();
  await expect(page.locator('.pg-original-details h3')).toHaveText(entry.name);
  await expect(page.locator('.pg-preview-heading h2')).toHaveText('Original website');
  assert.equal(await page.locator('html').getAttribute('data-page-theme'), 'arc', 'Original preview does not replace the selected component palette');
  assert.equal(new URL(page.url()).searchParams.get('page-theme'), 'arc');
}

async function expectOriginal(page, entry) {
  await page.locator('.pg-original-preview .resource-file-preview[data-preview-loaded="true"]').waitFor();
  const frame = originalFrame(page);
  const url = new URL(await frame.getAttribute('src'), origin);
  assert.equal(url.pathname, '/api/resources/' + identity(entry) + '/preview');
  assert.equal(url.searchParams.get('path'), entry.preview.path, 'Use the original full-page entrypoint');
  assert.equal(await frame.getAttribute('sandbox'), 'allow-scripts allow-forms');
  assert.equal(await frame.contentFrame().locator('body').evaluate(() => window.origin), 'null', 'Original preview stays isolated');
  assert.equal(await page.locator('iframe[title="Interactive component preview"]').count(), 0, 'An original theme is shown as its own page');
}

async function expectSource(page, entry, filePath) {
  const manifest = manifests.get(identity(entry));
  const file = manifest.files.find(file => file.path === filePath);
  assert.ok(file && !file.binary, identity(entry) + ': readable ' + filePath);
  const bytes = await readFile(mcpFile('content/eidova/' + (file.storagePath ?? `${manifest.sourcePath}/${file.path}`)));
  await page.getByLabel('File', { exact: true }).selectOption(filePath);
  await page.locator('.resource-file-content').waitFor();
  await expect(page.locator('.resource-file-content')).toHaveAttribute('aria-label', 'Contents of ' + filePath);
  assert.equal(await page.locator('.resource-file-content').textContent(), bytes.toString('utf8'), identity(entry) + ': source reader preserves exact text');
  const download = await page.getByRole('link', { name: 'Download file', exact: true }).getAttribute('href');
  const endpoint = new URL(download, origin);
  assert.equal(endpoint.pathname, '/api/resources/' + identity(entry) + '/file');
  assert.equal(endpoint.searchParams.get('path'), filePath);
  const response = await page.evaluate(async url => {
    const response = await fetch(url);
    return { status: response.status, type: response.headers.get('content-type'), bytes: Array.from(new Uint8Array(await response.arrayBuffer())) };
  }, endpoint.href);
  assert.equal(response.status, 200);
  assert.ok(response.type?.startsWith('application/octet-stream'));
  assert.deepEqual(Buffer.from(response.bytes), bytes, identity(entry) + ': download preserves original bytes for ' + filePath);
  checkedSources.push({ resource: identity(entry), path: filePath, bytes: bytes.length });
}

try {
  for (const width of [390, 1440]) for (const mode of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, colorScheme: mode, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/playground?page-theme=arc&mode=' + mode, { waitUntil: 'networkidle' });
    await page.locator('#playground').waitFor();
    assert.equal(await page.locator('html').getAttribute('data-theme'), mode);
    await expect(page.locator('.theme-picker-count')).toHaveText('452 themes');
    await openChooser(page);
    assert.deepEqual((await picker(page).locator('.theme-website-choice').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')))).sort(), websites.map(entry => 'Preview website theme: ' + entry.name).sort(), 'All original website identities remain in the merged list, including repeated names');
    await expect(picker(page).locator('.theme-catalog-choice')).toHaveCount(452);
    assert.equal(await picker(page).locator('.theme-menu-filters').count(), 0);
    const titles = await picker(page).locator('.theme-catalog-choice strong').allTextContents();
    assert.deepEqual(titles, [...titles].sort((a,b)=>a.localeCompare(b)), 'Website and component themes share one alphabetical list');
    assert.deepEqual((await picker(page).locator('.theme-choice:not(.theme-default-choice)').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')))).sort(), Object.values(palettes).map(theme => 'Apply page theme: ' + theme.title).sort());
    await expect(picker(page).locator('.theme-menu-count')).toHaveText('452 themes');
    const menu = await picker(page).boundingBox();
    assert.ok(menu && menu.x >= 0 && menu.y >= 0 && menu.x + menu.width <= width && menu.y + menu.height <= 1000, 'Chooser fits ' + width + '/' + mode);
    await page.screenshot({ path: `${output}/${width}-${mode}-chooser.png` });

    await expect(picker(page).locator('.theme-website-choice')).toHaveCount(websites.length);
    if (width === 1440 && mode === 'light') {
      // Search every stable ID so equal display names cannot conceal a missing entry.
      for (const entry of websites) {
        await search(page).fill(entry.id);
        await expect(picker(page).locator('.theme-website-choice')).toHaveCount(1);
        await expect(picker(page).locator('.theme-website-choice')).toHaveAttribute('aria-label', 'Preview website theme: ' + entry.name);
      }
    }
    await search(page).fill('no-theme-matches-zzzz');
    await expect(picker(page).locator('.theme-menu-options')).toContainText('No matching themes. Try another name.');
    await search(page).fill('');
    await search(page).press('ArrowDown');
    await expect(picker(page).locator('.theme-catalog-choice').first()).toBeFocused();
    await page.keyboard.press('End');
    await expect(picker(page).locator('.theme-catalog-choice').last()).toBeFocused();
    await page.keyboard.press('Home');
    await expect(picker(page).locator('.theme-default-choice')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('.theme-picker-trigger')).toBeFocused();

    if (width === 1440 && mode === 'light') {
      await chooseWebsite(page, reference);
      await expectOriginal(page, reference);
      await page.getByRole('button', { name: 'Read source & components', exact: true }).click();
      await page.getByRole('dialog', { name: reference.name + ' files', exact: true }).waitFor();
      await expectSource(page, reference, reference.entrypoint);
      await page.getByRole('button', { name: 'Close reader', exact: true }).press('Escape');
      await expect(page.getByRole('button', { name: 'Read source & components', exact: true })).toBeFocused();
    }

    const endpoint = '/api/resources/' + identity(authored);
    if (width === 1440 && mode === 'light') {
      await page.route('**' + endpoint + '/preview?*', route => route.abort());
      await chooseWebsite(page, authored);
      await page.locator('.pg-original-preview').getByText('This preview could not load. You can still read or download the original files.', { exact: true }).waitFor();
      await expect(page.getByRole('button', { name: 'Read source & components', exact: true })).toBeVisible();
      await page.unroute('**' + endpoint + '/preview?*');
      await page.getByRole('button', { name: 'Retry preview', exact: true }).click();
    } else await chooseWebsite(page, authored);
    await expectOriginal(page, authored);
    await page.getByRole('button', { name: 'Mobile', exact: true }).click();
    const mobileFrame = await originalFrame(page).boundingBox();
    assert.ok(mobileFrame && mobileFrame.width <= 375);
    await page.getByRole('button', { name: 'Desktop', exact: true }).click();

    const sourceButton = page.getByRole('button', { name: 'Read source & components', exact: true });
    if (width === 1440 && mode === 'light') await page.route('**' + endpoint, route => route.abort());
    await sourceButton.click();
    const dialog = page.getByRole('dialog', { name: authored.name + ' files', exact: true });
    await dialog.waitFor();
    if (width === 1440 && mode === 'light') {
      await dialog.getByText('Resource files could not load.', { exact: true }).waitFor();
      await page.unroute('**' + endpoint);
      await dialog.getByRole('button', { name: 'Retry loading files', exact: true }).click();
    }
    await page.getByLabel('File', { exact: true }).waitFor();
    await expectSource(page, authored, authored.entrypoint);
    await expectSource(page, authored, 'LICENSE');
    const options = await page.getByLabel('File', { exact: true }).locator('option').allTextContents();
    assert.ok(options.includes('preview.html') && options.includes('components-preview.html'));
    if (width === 1440 && mode === 'light') {
      await expectSource(page, authored, 'components-preview.html');
      await dialog.getByRole('button', { name: 'Preview design', exact: true }).click();
      await dialog.locator('.resource-file-preview[data-preview-loaded="true"]').waitFor();
      const componentUrl = new URL(await dialog.locator('.resource-file-preview').getAttribute('src'), origin);
      assert.equal(componentUrl.pathname, endpoint + '/preview');
      assert.equal(componentUrl.searchParams.get('path'), 'components-preview.html', 'Matching original components are previewed from their own source');
      assert.equal(await dialog.locator('.resource-file-preview').getAttribute('sandbox'), 'allow-scripts allow-forms');
    }
    const licenseUrl = new URL(await dialog.getByRole('link', { name: 'License', exact: true }).getAttribute('href'), origin);
    assert.equal(licenseUrl.pathname, endpoint + '/file');
    assert.equal(licenseUrl.searchParams.get('path'), 'LICENSE');
    await dialog.getByRole('button', { name: 'Close reader', exact: true }).press('Escape');
    await expect(sourceButton).toBeFocused();
    await expectOriginal(page, authored);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const violations = (await new AxeBuilder({ page }).exclude('iframe').analyze()).violations;
    views.push({ width, mode, violations });
    await page.screenshot({ path: `${output}/${width}-${mode}-original.png` });

    await page.getByRole('button', { name: 'Back to live components', exact: true }).click();
    await expect(page.locator('.pg-preview-heading h2')).toHaveText('Live components');
    await expect(page.frameLocator('iframe[title="Interactive component preview"]').locator('.block')).toHaveCount(8);
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), 'arc');
    await openChooser(page);
    await expect(picker(page).locator('.theme-choice:not(.theme-default-choice)')).toHaveCount(61);
    await search(page).fill(palettes.apple.title);
    await picker(page).getByRole('button', { name: 'Apply page theme: ' + palettes.apple.title, exact: true }).press('Enter');
    await page.waitForFunction(() => document.documentElement.dataset.pageTheme === 'apple');
    await page.goBack();
    await page.waitForFunction(() => document.documentElement.dataset.pageTheme === 'arc');
    await page.goForward();
    await page.waitForFunction(() => document.documentElement.dataset.pageTheme === 'apple');
    await context.close();
  }
  const report = { origin, websiteThemes: websites.length, componentPalettes: Object.keys(palettes).length, everyWebsiteIdSearched: true, realSourceEndpoints: true, fixtureResponses: false, previewAndManifestRetry: true, checkedSources, views, errors };
  await writeFile(output + '/receipt.json', JSON.stringify(report, null, 2));
  assert.deepEqual(errors, []);
  assert.ok(views.every(view => view.violations.length === 0), 'New full-theme states have no Axe violations');
  console.log(JSON.stringify({ websiteThemes: websites.length, componentPalettes: Object.keys(palettes).length, views: views.length, sourceChecks: checkedSources.length, violations: views.flatMap(view => view.violations), errors }));
} finally { await browser.close(); }
