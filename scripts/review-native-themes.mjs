import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { browserLaunchOptions } from './verification-config.mjs';
import { requireNextProduction } from './overhaul-public-contracts.mjs';
import { assertOpaquePreview, assertResourceBytes } from './resources-gate-contract.mjs';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const { revision, entries } = JSON.parse(await readFile('public/theme-assets/index.json', 'utf8'));
const ids = entries.map(theme => theme.id);
const selected = entries.find(theme => theme.id === 'recent-sueneo0');
assert.equal(entries.length, 452);
assert.equal(new Set(ids).size, 452, 'Every catalog identity is unique.');
assert.ok(selected?.siteTheme && selected.siteTheme.revision === selected.revision, 'The preview has one matching site-theme revision.');

const production = await requireNextProduction({ origin });
const get = path => fetch(new URL(path, origin), { signal: AbortSignal.timeout(10000) });
const indexResponse = await get('/theme-assets/index.json');
assert.equal(indexResponse.status, 200);
const liveIndex = await indexResponse.json();
assert.equal(liveIndex.revision, revision);
assert.deepEqual(liveIndex.entries.map(theme => theme.id).sort(), ids.sort());
const manifestResponse = await get(selected.manifestUrl);
assert.equal(manifestResponse.status, 200);
const manifest = await manifestResponse.json();
assert.equal(manifest.id, selected.id);
assert.equal(manifest.revision, selected.revision);

const browser = await chromium.launch(browserLaunchOptions());
const errors = [];
const shell = page => page.locator('.site-theme-frame');

async function expectTheme(page, id, appearance) {
  await expect(shell(page)).toHaveAttribute('data-site-theme', id);
  await expect(shell(page)).toHaveAttribute('data-appearance', appearance);
  await expect(shell(page)).toHaveAttribute('data-theme-readiness', 'ready');
}

async function checkDownload(link, path, file) {
  await expect(link).toHaveAttribute('href', path);
  await expect(link).toHaveAttribute('download', '');
  const response = await get(path);
  assert.equal(response.status, 200);
  assertResourceBytes(Buffer.from(await response.arrayBuffer()), file);
}

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, colorScheme: 'light', reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));

  await page.setViewportSize({ width: 954, height: 702 });
  await page.goto(origin + '/themes?theme=draft-tallymark&mode=light&kind=system');
  await expectTheme(page, 'draft-tallymark', 'light');
  const contrast = await page.getByText('Theme catalog / 452 themes', { exact: true }).evaluate(label => {
    function luminance(color) {
      const [r, g, b] = color.match(/[0-9.]+/g).map(channel => {
        const value = Number(channel) / 255;
        return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
      });
      return .2126 * r + .7152 * g + .0722 * b;
    }
    const ink = luminance(getComputedStyle(label).color);
    const paper = luminance(getComputedStyle(label.closest('.site-theme-frame')).backgroundColor);
    return (Math.max(ink, paper) + .05) / (Math.min(ink, paper) + .05);
  });
  assert.ok(contrast >= 4.5, 'The small Tallymark label stays readable in light mode.');
  await expect(page.getByText('1–24 of 452 themes', { exact: true })).toBeVisible();
  await expect(page.locator('main [name=kind]')).toHaveCount(0);
  await expect(page.locator('main figure img')).toHaveCount(24);
  const groups = page.locator('.footer-top nav');
  await expect(groups).toHaveCount(3);
  const footerRoutes = await page.locator('footer a').evaluateAll(links => links
    .filter(link => link.origin === location.origin && !link.pathname.includes('.'))
    .map(link => link.pathname).sort());
  assert.deepEqual(footerRoutes, ['/', '/comparison', '/docs', '/playground', '/resources', '/setup', '/themes']);
  for (const nav of await groups.all()) {
    await expect(nav.getByRole('listitem')).toHaveCount(await nav.getAttribute('aria-label') === 'Explore' ? 4 : 3);
    const title = await nav.getByRole('heading').boundingBox();
    const list = await nav.getByRole('list').boundingBox();
    assert.ok(list.y >= title.y + title.height && Math.abs(list.x - title.x) < 1, 'Footer links sit below their heading.');
  }
  await page.setViewportSize({ width: 1440, height: 960 });

  await page.goto(origin + '/themes?theme=draft-prism-meadow&mode=dark', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { level: 1, name: 'Find a theme for your website.' })).toBeVisible();
  await expectTheme(page, 'draft-prism-meadow', 'dark');
  await expect(page.getByRole('navigation', { name: 'Theme catalog pages', exact: true }).getByRole('link', { name: 'Next page', exact: true })).toHaveAttribute('href', /theme=draft-prism-meadow.*mode=dark/);

  await page.goto(origin + '/playground', { waitUntil: 'networkidle' });
  await expectTheme(page, 'artulo-default', 'system');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(shell(page)).toHaveCSS('color-scheme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  const chooser = page.getByRole('region', { name: 'Find a direction', exact: true });
  const search = chooser.getByRole('searchbox', { name: 'Search themes', exact: true });
  await search.fill(selected.id);
  await search.press('Enter');
  const result = chooser.locator(`a[href*="preview=${selected.id}"]`);
  await expect(result).toHaveCount(1);
  await result.press('Enter');
  const preview = page.getByRole('region', { name: `${selected.title} website preview`, exact: true });
  const frame = preview.locator('iframe');
  await expect(frame).toHaveAttribute('src', selected.previewUrl);
  await expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-forms allow-downloads');
  await frame.contentFrame().locator('#viewer').waitFor();
  assert.equal(await frame.contentFrame().locator('body').evaluate(() => window.origin), 'null', 'The standalone website stays on an opaque iframe origin.');
  const previewResponse = await get(selected.previewUrl);
  assertOpaquePreview(previewResponse);
  await previewResponse.body.cancel();
  await preview.getByRole('button', { name: 'Mobile', exact: true }).click();
  await expect(preview.getByRole('button', { name: 'Mobile', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const mobileFrame = await frame.boundingBox();
  assert.ok(mobileFrame && mobileFrame.width <= 390, 'The mobile preview uses the narrow device width.');
  const initialFrame = await frame.elementHandle();
  await preview.getByRole('button', { name: 'Reload preview', exact: true }).press('Enter');
  await expect.poll(() => initialFrame.evaluate(node => node.isConnected)).toBe(false);
  await expect(preview.getByRole('status')).toContainText('mobile width');
  await frame.contentFrame().locator('#viewer').waitFor();

  await page.getByRole('button', { name: 'Apply to website', exact: true }).click();
  await expectTheme(page, selected.id, 'system');
  await expect(shell(page)).toHaveAttribute('data-theme-revision', selected.revision);
  const asset = page.locator(`link[data-artulo-theme-asset="${selected.id}"][rel="stylesheet"]`);
  await expect(asset).toHaveAttribute('href', selected.siteTheme.css);
  const appliedUrl = new URL(page.url());
  assert.equal(appliedUrl.searchParams.get('q'), selected.id);
  assert.equal(appliedUrl.searchParams.get('preview'), selected.id);
  assert.equal(appliedUrl.hash, '#playground');
  await page.goBack();
  await expectTheme(page, 'artulo-default', 'system');
  await expect(asset).toHaveCount(0);
  await page.goForward();
  await expectTheme(page, selected.id, 'system');
  const settings = page.locator('.design-menu summary');
  await expect(page.locator('.site-theme-controls')).toBeHidden();
  await settings.press('Enter');
  await page.getByRole('combobox', { name: 'Appearance', exact: true }).selectOption('light');
  await expectTheme(page, selected.id, 'light');
  await page.keyboard.press('Escape');
  await expect(settings).toBeFocused();
  await expect(page.locator('.site-theme-controls')).toBeHidden();
  await page.goto(origin + '/playground?preview=' + selected.id, { waitUntil: 'networkidle' });
  await expectTheme(page, selected.id, 'light');

  await page.locator('.desktop-navigation').getByRole('link', { name: 'Docs', exact: true }).click();
  await expect(page).toHaveURL(/\/docs\?theme=recent-sueneo0&mode=light/);
  await expectTheme(page, selected.id, 'light');
  await expect(page.getByRole('heading', { level: 1, name: 'The manual.', exact: true })).toBeVisible();
  await page.reload({ waitUntil: 'networkidle' });
  await expectTheme(page, selected.id, 'light');
  await settings.click();
  await page.getByRole('button', { name: 'Reset website design', exact: true }).click();
  await expectTheme(page, 'artulo-default', 'light');
  await expect(asset).toHaveCount(0);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('artulo-site-appearance-v1')).themeId), null);

  await page.goto(origin + '/?theme=recent-ovghzcw&mode=dark', { waitUntil: 'networkidle' });
  await expectTheme(page, 'recent-ovghzcw', 'dark');
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(page.locator('.lustre-index')).toBeVisible();
    await expect(page.locator('#connect')).toBeVisible();
    await page.locator('.home-actions a[href="#connect"]').click();
    await expect(page.getByRole('link', { name: 'Read the setup guide' })).toBeInViewport();
  }

  await page.goto(origin + '/themes/draft-tallymark?theme=draft-baseline-clickhouse&mode=dark');
  await expectTheme(page, 'draft-baseline-clickhouse', 'dark');
  const apply = page.getByRole('button', { name: 'Apply to website', exact: true });
  await expect(apply).toBeEnabled();
  assert.ok((await apply.boundingBox()).width >= 100, 'The Apply action has room for its label.');
  await apply.click();
  await expectTheme(page, 'draft-tallymark', 'dark');
  await expect(page.locator('.site-theme-controls')).toBeHidden();
  for (const [id, width] of [['draft-tallymark', 390], ['draft-tallymark', 1440], ['replicate', 1440], ['draft-cartridge-shelf', 1440]]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(origin + '/?theme=' + id + '&mode=dark');
    await expectTheme(page, id, 'dark');
    await page.evaluate(() => document.fonts.ready);
    const controls = page.locator('.site-theme-controls');
    await expect(controls).toBeHidden();
    const title = page.locator('#hero-title');
    await expect(title).toBeInViewport();
    const before = await title.boundingBox();
    assert.ok(before.y + before.height <= (await page.locator('#collection-title').boundingBox()).y);
    await settings.click();
    await expect(controls).toBeInViewport({ ratio: 1 });
    assert.deepEqual(await title.boundingBox(), before, 'Opening design settings leaves the page in place.');
    await page.keyboard.press('Escape');
    await expect(settings).toBeFocused();
  }

  for (const [route, id, selector] of [
    ['/docs', 'recent-a85mqyr', '.docs-content'],
    ['/resources', 'draft-baseline-framer', '.resource-record > div'],
    ['/themes', 'linear-quality', 'section[aria-label="Theme catalog"] li h2'],
  ]) {
    await page.setViewportSize({ width: 1100, height: 844 });
    await page.goto(origin + route + '?theme=' + id + '&mode=dark');
    await expectTheme(page, id, 'dark');
    const widths = await page.locator(selector).evaluateAll(nodes => nodes.map(node => node.clientWidth));
    assert.ok(widths.length && Math.min(...widths) >= 140, id + ' leaves readable room for ' + selector);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  }

  await page.goto(origin + '/docs?theme=artistic&mode=dark');
  await page.locator('footer').getByRole('link', { name: 'Comparison', exact: true }).click();
  await expectTheme(page, 'artistic', 'dark');
  assert.equal(new URL(page.url()).pathname, '/comparison');
  await page.getByRole('link', { name: 'Read the review checks', exact: true }).click();
  await expectTheme(page, 'artistic', 'dark');
  assert.equal(new URL(page.url()).pathname, '/docs');

  for (const width of [390, 1440]) for (const appearance of ['light', 'dark']) {
    await page.setViewportSize({ width, height: 960 });
    await page.goto(origin + '/comparison?theme=artulo-default&mode=' + appearance);
    await expectTheme(page, 'artulo-default', appearance);
    await expect(page.getByRole('heading', { name: 'Results pending', exact: true })).toBeVisible();
    const details = page.locator('details.docs-capture-example');
    const summary = details.locator('summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(details).toHaveAttribute('open', '');
    const illustration = details.locator('iframe');
    await expect(illustration).toHaveAttribute('sandbox', '');
    await expect(illustration).toHaveAttribute('referrerpolicy', 'no-referrer');
    await illustration.scrollIntoViewIfNeeded();
    const preview = page.frameLocator('details.docs-capture-example iframe');
    await expect(preview.locator('body')).toContainText('excluded from the benchmark');
    assert.equal(await preview.locator('html').evaluate(() => window.origin), 'null');
    await summary.focus();
    await page.keyboard.press('Space');
    await expect(details).not.toHaveAttribute('open', '');
    for (const fontSize of ['100%', '200%']) {
      await page.evaluate(value => { document.documentElement.style.fontSize = value; }, fontSize);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Comparison fits at ' + width + 'px and ' + fontSize);
      if (width === 390 && fontSize === '200%') {
        const fragments = await page.locator('.comparison-heading h1').evaluate(heading => {
          const range = document.createRange();
          range.setStart(heading.firstChild, 6);
          range.setEnd(heading.firstChild, heading.firstChild.length);
          return range.getClientRects().length;
        });
        assert.equal(fragments, 1, 'The enlarged heading keeps the word comparison intact.');
      }
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
    const audit = await new AxeBuilder({ page }).exclude('iframe').analyze();
    assert.deepEqual(audit.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) })), []);
  }

  const reader = entries.find(entry => entry.id === 'claude');
  assert.ok(reader?.previewUrl);
  const readerUrl = new URL(reader.previewUrl, origin).href;
  await page.goto(readerUrl);
  await page.locator('.spread nav a[href="#ivory"]').click();
  await expect(page.locator('#ivory')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(readerUrl);
  await expect(page.locator('#tide')).toBeVisible();
  await expect(page.locator('#ivory')).toBeHidden();
  await expect(page.locator('.spread nav a[aria-current]')).toHaveAttribute('href', '#tide');
  await page.goForward();
  await expect(page.locator('#ivory')).toBeVisible();
  await page.locator('a.name[href="#top"]').click();
  await expect(page).toHaveURL(readerUrl + '#top');
  await expect(page.locator('#ivory')).toBeVisible();
  await context.close();

  const blocked = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light', reducedMotion: 'reduce' });
  await blocked.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } }));
  const linked = await blocked.newPage();
  linked.on('pageerror', error => errors.push(error.message));
  await linked.goto(origin + `/playground?preview=${selected.id}&theme=${selected.id}&mode=dark`, { waitUntil: 'networkidle' });
  await expectTheme(linked, selected.id, 'dark');
  assert.ok(await linked.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Mobile host page has no horizontal overflow.');
  await linked.getByRole('link', { name: 'Design and source details', exact: true }).press('Enter');
  await expectTheme(linked, selected.id, 'dark');
  await linked.getByText('Source and downloads', { exact: true }).click();
  await linked.getByRole('link', { name: 'Read website source', exact: true }).press('Enter');
  await expectTheme(linked, selected.id, 'dark');
  const files = linked.getByRole('region', { name: 'Source files', exact: true });
  const entryFile = manifest.files.find(file => file.path === manifest.entrypoint);
  assert.ok(entryFile, 'The preview entrypoint is listed in the same manifest.');
  await checkDownload(files.getByRole('link', { name: `Download ${manifest.entrypoint}`, exact: true }), selected.previewUrl, entryFile);
  await checkDownload(files.getByRole('link', { name: 'Download complete source', exact: true }), selected.downloadUrl, manifest.download);
  const { violations } = await new AxeBuilder({ page: linked }).analyze();
  assert.deepEqual(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) })), []);
  await linked.goto(origin + '/?theme=%21invalid&mode=dark', { waitUntil: 'networkidle' });
  await expectTheme(linked, 'artulo-default', 'dark');
  await expect(linked.getByRole('alert').filter({ hasText: 'This theme link is not valid' })).toBeVisible();
  await blocked.close();

  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ build: production.buildId, catalogRevision: revision, entries: entries.length, selected: selected.id, chrome: browser.version(), workflows: ['catalog appearance, pagination and keyboard search', 'opaque responsive standalone preview and reload', 'apply, history, saved appearance, navigation and reset', 'mobile storage-disabled navigation, byte-exact source downloads and invalid-link fallback'], axeViolations: violations.length, errors }));
} finally {
  await browser.close();
}
