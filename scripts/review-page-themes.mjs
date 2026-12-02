import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { browserLaunchOptions } from './verification-config.mjs';
import AxeBuilder from '@axe-core/playwright';
import { themeHtml } from '../src/theme-html.ts';
import { defaultDesignSystemId } from '../src/design-catalog.ts';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const previewOnly = process.argv.includes('--preview-only');
const globalOnly = process.argv.includes('--global-only');
const themes = JSON.parse(await readFile('src/catalog-themes.json', 'utf8'));
const families = JSON.parse(await readFile('src/previews/source-catalog.json', 'utf8')).map(source => ({ ...source, representative: source.id }));
const sourceSystems = new Map(JSON.parse(await readFile('src/resource-catalog.json', 'utf8')).entries.filter(entry => entry.kind === 'design-systems').map(entry => [entry.id, entry]));
const catalog = Object.fromEntries(Object.entries(themes).map(([id, theme]) => [id, { ...theme, id, license: sourceSystems.get(id)?.license ?? theme.license }]));
assert.equal(Object.keys(themes).length, 62);
assert.equal(families.length, 3);
const snapshot = JSON.stringify(themes);
const samples = Object.fromEntries(Object.entries(catalog).map(([id, theme]) => [id, Object.fromEntries(['light', 'dark'].map(mode => [mode, themeHtml(theme, mode)]))]));
assert.equal(JSON.stringify(themes), snapshot, 'HTML generation preserves original catalog data');

const browser = await chromium.launch(browserLaunchOptions());
const errors = [];
async function expectPalette(page, id, mode) {
  await page.locator('main').waitFor();
  await page.waitForFunction(({ id, mode }) => (document.documentElement.dataset.pageTheme ?? null) === id && document.documentElement.dataset.theme === mode, { id, mode });
  const palette = themes[id ?? defaultDesignSystemId].modes[mode];
  const expected = Object.fromEntries(Object.entries({ ...palette.tokens, ...palette.siteOverrides }).filter(([name]) => !name.startsWith('--font-')));
  const actual = await page.locator('html').evaluate((node, names) => Object.fromEntries(names.map(name => [name, node.style.getPropertyValue(name)])), Object.keys(expected));
  assert.deepEqual(actual, expected, (id ?? 'Eidova default') + ': exact effective tokens in ' + mode);
  const pickerCount = await page.locator('.page-theme-picker').count();
  assert.equal(pickerCount, new URL(page.url()).pathname === '/playground' ? 1 : 0, 'Theme selection is available only on Playground');
  assert.equal(await page.locator('.site-header .page-theme-picker').count(), 0, 'The shared header has no duplicate theme picker');
}
async function choose(page, id) {
  await page.locator('.theme-picker-trigger').click();
  if (id) {
    await page.getByRole('searchbox', { name: 'Search page themes', exact: true }).fill(themes[id].title);
    await page.getByRole('button', { name: 'Apply page theme: ' + themes[id].title, exact: true }).click();
  } else await page.locator('.theme-default-choice').click();
}
async function setUrlPalette(page, id, mode) {
  await page.evaluate(({ id, mode }) => {
    const url = new URL(location.href);
    url.searchParams.set('page-theme', id);
    url.searchParams.set('mode', mode);
    history.replaceState(null, '', url);
    dispatchEvent(new PopStateEvent('popstate'));
  }, { id, mode });
}

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'light', reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  if (!previewOnly) {
    await page.goto(origin + '/', { waitUntil: 'networkidle' });
    await expectPalette(page, null, 'light');
    await page.locator('.desktop-navigation').getByRole('link', { name: 'Docs', exact: true }).click();
    await expectPalette(page, null, 'light');
    assert.equal(new URL(page.url()).searchParams.has('mode'), false, 'Navigation keeps the implicit system appearance');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expectPalette(page, null, 'dark');
    await page.evaluate(() => localStorage.setItem('eidova-theme', 'light'));
    await page.goto(origin + '/', { waitUntil: 'networkidle' });
    await expectPalette(page, null, 'light');
    await page.locator('.desktop-navigation').getByRole('link', { name: 'Docs', exact: true }).click();
    await expectPalette(page, null, 'light');
    assert.equal(new URL(page.url()).searchParams.get('mode'), 'light', 'Navigation carries a saved explicit appearance');
    await page.goto(origin + '/?mode=dark', { waitUntil: 'networkidle' });
    await expectPalette(page, null, 'dark');
    await page.locator('.desktop-navigation').getByRole('link', { name: 'Docs', exact: true }).click();
    await expectPalette(page, null, 'dark');
    assert.equal(new URL(page.url()).searchParams.get('mode'), 'dark', 'The explicit URL appearance overrides a saved choice');
    await page.evaluate(() => localStorage.clear());
    await page.emulateMedia({ colorScheme: 'light' });
  }
  await page.goto(origin + '/playground?page-theme=eidova-default&mode=light', { waitUntil: 'networkidle' });
  if (!previewOnly) {
    assert.equal(await page.locator('#playground .page-theme-picker').count(), 1, 'Theme selection lives in Playground');
    assert.equal(await page.locator('.site-header .page-theme-picker').count(), 0, 'Theme selection is not duplicated in the header');
    const trigger = page.locator('.theme-picker-trigger');
    await trigger.click();
    const choices = await page.locator('.theme-choice:not(.theme-default-choice)').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')));
    assert.deepEqual(choices.sort(), Object.values(themes).map(theme => 'Apply page theme: ' + theme.title).sort());
    const search = page.getByRole('searchbox', { name: 'Search page themes', exact: true });
    assert.ok(await search.evaluate(node => node === document.activeElement));
    await search.fill('nothing-matches-this-theme');
    await page.getByText('No matching themes. Try another name.', { exact: true }).waitFor();
    await page.keyboard.press('Escape');
    assert.ok(await trigger.evaluate(node => node === document.activeElement));
    for (const [id] of Object.entries(themes)) for (const mode of ['light', 'dark']) {
      await setUrlPalette(page, id, mode);
      await expectPalette(page, id, mode);
    }
    for (const id of ['unknown', '__proto__', 'constructor', 'airtable', 'bmw', 'vintage', 'warm-editorial']) {
      await setUrlPalette(page, id, 'light');
      await expectPalette(page, null, 'light');
    }
    await choose(page, 'apple');
    await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
    await page.reload({ waitUntil: 'networkidle' });
    await expectPalette(page, 'apple', 'dark');
    for (const route of ['/docs', '/resources', '/', '/playground']) {
      await page.goto(origin + route, { waitUntil: 'networkidle' });
      await expectPalette(page, 'apple', 'dark');
    }
    await choose(page, 'linear-quality');
    await expectPalette(page, 'linear-quality', 'dark');
    await page.goBack();
    await expectPalette(page, 'apple', 'dark');
    await page.goForward();
    await expectPalette(page, 'linear-quality', 'dark');
    await choose(page, null);
    assert.equal(await page.evaluate(() => localStorage.getItem('eidova-page-theme')), null);
    await page.goto(origin + '/playground?page-theme=eidova-default&mode=light', { waitUntil: 'networkidle' });
    await expectPalette(page, null, 'light');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('.theme-picker-trigger').click();
    const menu = await page.getByRole('dialog', { name: 'Choose a page theme', exact: true }).boundingBox();
    assert.ok(menu && menu.x >= 0 && menu.y >= 0 && menu.x + menu.width <= 390 && menu.y + menu.height <= 844);
    await page.keyboard.press('Escape');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await mkdir('.work/page-themes', { recursive: true });
    await page.screenshot({ path: '.work/page-themes/mobile-theme-controls.png' });

    const blocked = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    await blocked.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } }));
    const linked = await blocked.newPage();
    linked.on('pageerror', error => errors.push(error.message));
    await linked.goto(origin + '/?page-theme=apple&mode=dark', { waitUntil: 'networkidle' });
    for (const name of ['Docs', 'Resources', 'Playground']) {
      await linked.locator('.desktop-navigation').getByRole('link', { name, exact: true }).click();
      await expectPalette(linked, 'apple', 'dark');
      assert.equal(new URL(linked.url()).searchParams.get('page-theme'), 'apple');
    }
    await choose(linked, null);
    await linked.locator('.desktop-navigation').getByRole('link', { name: 'Docs', exact: true }).click();
    await expectPalette(linked, null, 'dark');
    assert.equal(new URL(linked.url()).searchParams.get('page-theme'), 'eidova-default');
    await blocked.close();
  }

  if (!globalOnly) {
    for (const family of families) {
      await page.goto(origin + '/?specimen=' + family.representative + '&page-theme=apple&mode=light', { waitUntil: 'networkidle' });
      await page.getByRole('textbox', { name: 'Workspace name', exact: true }).waitFor();
      assert.equal(await page.locator('html').getAttribute('data-page-theme'), null, 'Original specimens retain their own tokens');
      assert.equal(await page.locator('html').getAttribute('data-theme'), family.scheme);
      assert.equal(await page.locator('html').evaluate(node => node.style.getPropertyValue('--primary')), '');
    }
    await page.goto(origin + '/?specimen=minimal-light', { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Preview unavailable', exact: true }).waitFor();

    const offline = await browser.newContext({ offline: true, viewport: { width: 390, height: 1000 }, reducedMotion: 'reduce' });
    const sample = await offline.newPage();
    const requests = [];
    sample.on('request', request => requests.push(request.url()));
    sample.on('pageerror', error => errors.push(error.message));
    const contracts = Object.entries(catalog).flatMap(([id, theme]) => ['light', 'dark'].map(mode => ({ id, mode, title: theme.title, html: samples[id][mode] })));
    const invalid = await sample.evaluate(items => items.flatMap(({ id, mode, title, html }) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const valid = doc.documentElement.lang === 'en' && doc.title === title + ' — HTML sample' && doc.querySelectorAll('main').length === 1 && doc.querySelector('label[for="sample-project-name"]')?.textContent === 'Project name' && doc.querySelector('#sample-project-name')?.required && doc.querySelectorAll('script').length === 1 && !doc.querySelector('script[src],link,iframe,img,[action]') && doc.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content.includes("default-src 'none'");
      return valid ? [] : [id + ': ' + mode];
    }), contracts);
    assert.deepEqual(invalid, [], 'All approved theme exports have self-contained, labeled structure');
    for (const id of ['vercel', 'linear-quality', 'brutalism']) for (const width of [390, 1440, 1728]) {
      await sample.goto('about:blank');
      await sample.setViewportSize({ width, height: 1000 });
      await sample.setContent(samples[id][themes[id].scheme]);
      await sample.getByRole('textbox', { name: 'Project name', exact: true }).fill('Offline preview');
      await sample.getByRole('button', { name: 'Save sample', exact: true }).click();
      assert.equal(await sample.getByRole('status').textContent(), 'Sample saved. Changes stay in this preview.');
      assert.ok(await sample.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual((await new AxeBuilder({ page: sample }).analyze()).violations, []);
    }
    assert.deepEqual(requests, [], 'Standalone theme samples work offline');
    await offline.close();
  }
  await context.close();
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ approvedThemes: Object.keys(themes).length, invalidThemeFallback: !previewOnly, appearanceHistoryAndStorage: !previewOnly, originalSpecimens: !globalOnly, offlineThemeExports: !globalOnly, errors }));
} finally { await browser.close(); }
