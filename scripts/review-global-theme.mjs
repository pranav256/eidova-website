import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const consolidationOnly = process.argv.includes('--consolidation-only');
const themes = JSON.parse(await readFile('src/catalog-themes.json', 'utf8'));
const consolidations = JSON.parse(await readFile('src/theme-consolidations.json', 'utf8'));
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined, headless: true });
const errors = [], checks = [];

async function expectPalette(page, id, mode) {
  await page.waitForFunction(({ id, mode }) => document.documentElement.dataset.pageTheme === id && document.documentElement.dataset.theme === mode, { id, mode });
  const expected = { ...themes[id].modes[mode].tokens, ...themes[id].modes[mode].siteOverrides };
  const actual = await page.locator('html').evaluate((node, names) => Object.fromEntries(names.map(name => [name, node.style.getPropertyValue(name)])), Object.keys(expected));
  assert.deepEqual(actual, expected);
  assert.equal(await page.locator('.page-theme-picker').count(), 1, 'Every site page has one theme picker');
  assert.match(await page.locator('.theme-picker-trigger').textContent(), new RegExp(themes[id].title));
  const code = await page.locator('html').evaluate(node => {
    const style = getComputedStyle(node);
    return ['--code', '--code-foreground', '--code-muted', '--code-header'].map(name => style.getPropertyValue(name).trim());
  });
  const roles = await page.locator('html').evaluate(node => {
    const style = getComputedStyle(node);
    return ['--card', '--card-foreground', '--muted-foreground', '--secondary'].map(name => style.getPropertyValue(name).trim());
  });
  assert.deepEqual(code, roles, 'Code surfaces follow the selected semantic palette');
  if (await page.locator('.config-panel').count()) {
    const colors = await page.locator('.config-panel').evaluate(node => ({ panel: getComputedStyle(node).getPropertyValue('--primary').trim(), root: getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() }));
    assert.equal(colors.panel, colors.root, 'Installation controls inherit the selected palette');
  }
}

async function choose(page, id) {
  await page.getByRole('button', { name: /Choose page theme:/ }).click();
  await page.getByRole('searchbox', { name: 'Search page themes', exact: true }).fill(themes[id].title);
  await page.getByRole('button', { name: 'Apply page theme: ' + themes[id].title, exact: true }).click();
}

try {
  const context = await browser.newContext({ viewport: { width: 1728, height: 1000 }, colorScheme: 'light', reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  if (consolidationOnly) {
    await page.goto(origin + '/?page-theme=eidova-default&mode=light', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Choose page theme:/ }).click();
    const choices = await page.locator('.theme-choice:not(.theme-default-choice)').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label').slice('Apply page theme: '.length)));
    assert.equal(choices.length, Object.keys(themes).length, 'The picker offers exactly the retained catalog');
    assert.deepEqual(choices.sort(), Object.values(themes).map(theme => theme.title).sort(), 'The picker has no retired aliases or duplicate choices');
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('slider', { name: 'Page theme', exact: true }).getAttribute('max'), String(Object.keys(themes).length));
    await page.getByRole('button', { name: 'Show all themes', exact: true }).click();
    assert.equal(await page.locator('.theme-list > .theme-row').count(), Object.keys(themes).length);
    assert.equal(await page.locator('.theme-aliases').count(), 0, 'Retired aliases are absent from the browser');
    for (const [retired, canonical] of Object.entries(consolidations)) {
      for (const mode of ['light', 'dark']) {
        await page.evaluate(({ retired, mode }) => {
          const url = new URL(location.href);
          url.searchParams.set('page-theme', retired);
          url.searchParams.set('mode', mode);
          history.replaceState(null, '', url);
          window.dispatchEvent(new PopStateEvent('popstate'));
        }, { retired, mode });
        await expectPalette(page, canonical, mode);
      }
      await page.evaluate(retired => {
        localStorage.setItem('eidova-page-theme', retired);
        const url = new URL(location.href);
        url.searchParams.delete('page-theme');
        history.replaceState(null, '', url);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, retired);
      await expectPalette(page, canonical, 'dark');
    }
    await page.reload({ waitUntil: 'networkidle' });
    await expectPalette(page, Object.values(consolidations).at(-1), 'dark');
    const deepLinks = [...new Set(['warm-editorial', 'agentic', Object.keys(consolidations).find(id => id.includes('hps-')), Object.keys(consolidations).find(id => id.includes('presenter'))].filter(Boolean))];
    for (const [index, retired] of deepLinks.entries()) {
      const canonical = consolidations[retired];
      const route = ['/', '/docs', '/resources', '/showcase'][index];
      await page.goto(origin + route + '?page-theme=' + retired + '&mode=light', { waitUntil: 'networkidle' });
      await expectPalette(page, canonical, 'light');
      await page.goto(origin + '/?page-theme=eidova-default&preview=' + retired + '&mode=light', { waitUntil: 'networkidle' });
      await page.getByRole('dialog', { name: themes[canonical].title + ' preview', exact: true }).waitFor();
      await page.waitForURL(url => url.searchParams.get('preview') === canonical);
      assert.equal(await page.locator('html').getAttribute('data-page-theme'), null, 'A retired preview link preserves the explicit default');
      await page.getByRole('button', { name: 'Close preview', exact: true }).click();
    }
    await page.evaluate(() => localStorage.setItem('eidova-page-theme', 'warm-editorial'));
    await page.goto(origin + '/?page-theme=eidova-default&mode=light', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), null, 'An explicit default overrides a saved retired selection');
    await choose(page, 'artistic');
    await page.getByRole('button', { name: 'Restore default', exact: true }).click();
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), null);
    assert.equal(await page.evaluate(() => localStorage.getItem('eidova-page-theme')), null, 'Reset clears the saved selection');
    await page.goto(origin + '/docs', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), null, 'Reset persists across routes');
    for (const id of ['airtable', 'linear', 'minimal-light']) {
      await page.goto(origin + '/?page-theme=' + id + '&mode=dark', { waitUntil: 'networkidle' });
      assert.equal(await page.locator('html').getAttribute('data-page-theme'), null, id + ': excluded page themes fall back to the default');
      await page.getByRole('button', { name: /Choose page theme:/ }).click();
      assert.equal(await page.getByRole('button', { name: 'Apply page theme: ' + id, exact: true }).count(), 0);
      await page.keyboard.press('Escape');
    }
    await page.evaluate(() => localStorage.setItem('eidova-page-theme', 'airtable'));
    await page.goto(origin + '/docs?mode=dark', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), null, 'A saved excluded theme falls back to the default');
    await page.goto(origin + '/showcase', { waitUntil: 'networkidle' });
    const specimenIds = await page.locator('#design-family option').evaluateAll(options => options.map(option => option.value));
    assert.ok(specimenIds.length > 0 && specimenIds.every(id => Object.hasOwn(themes, id)), 'Showcase offers only approved specimen themes');
    await page.goto(origin + '/?specimen=minimal-light', { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Preview unavailable', exact: true }).waitFor();
    await context.close();
    assert.deepEqual(errors, []);
    console.log(Object.keys(consolidations).length + ' retired selections resolve in both modes and from saved settings; ' + Object.keys(themes).length + ' picker/browser choices, representative old page and preview links, and explicit reset pass.');
  } else {
  for (const route of ['/', '/docs', '/resources', '/showcase']) for (const mode of ['light', 'dark']) {
    await page.goto(origin + route + '?page-theme=bmw&mode=' + mode, { waitUntil: 'networkidle' });
    await expectPalette(page, 'bmw', mode);
    checks.push({ route, mode, palette: 'bmw' });
  }
  await page.goto(origin + '/?page-theme=bmw&mode=light', { waitUntil: 'networkidle' });
  await choose(page, 'precision-light');
  await expectPalette(page, 'precision-light', 'light');
  assert.match(await page.locator('.page-theme-controls').textContent(), /Precision Light/, 'Header changes update the page controls');
  await page.getByRole('searchbox', { name: 'Search themes', exact: true }).fill('BMW');
  await page.getByRole('button', { name: 'Apply to site: BMW', exact: true }).click();
  await expectPalette(page, 'bmw', 'light');
  await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
  await expectPalette(page, 'bmw', 'dark');
  await page.goto(origin + '/docs', { waitUntil: 'networkidle' });
  await expectPalette(page, 'bmw', 'dark');
  await choose(page, 'precision-light');
  await expectPalette(page, 'precision-light', 'dark');
  await page.reload({ waitUntil: 'networkidle' });
  await expectPalette(page, 'precision-light', 'dark');
  await page.goto(origin + '/?specimen=editorial-dark&page-theme=bmw&mode=dark', { waitUntil: 'networkidle' });
  await page.getByRole('textbox', { name: 'Workspace name', exact: true }).waitFor();
  assert.equal(await page.locator('html').getAttribute('data-page-theme'), null, 'Original specimens retain their identity');
  assert.equal(await page.locator('html').getAttribute('data-theme'), themes['editorial-dark'].scheme);
  assert.equal(await page.locator('html').evaluate(node => node.style.getPropertyValue('--primary')), '');
  await context.close();

  await mkdir('.work/global-theme', { recursive: true });
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', reducedMotion: 'reduce', deviceScaleFactor: 1 });
  const mobilePage = await mobile.newPage();
  mobilePage.on('pageerror', error => errors.push(error.message));
  await mobilePage.goto(origin + '/docs?page-theme=bmw&mode=dark', { waitUntil: 'networkidle' });
  await expectPalette(mobilePage, 'bmw', 'dark');
  await mobilePage.evaluate(() => document.fonts.ready);
  const mobileHeader = await mobilePage.locator('.site-header').evaluate(node => {
    const rect = node.getBoundingClientRect();
    const controls = [...node.querySelectorAll('.header-actions button, .header-actions input')].filter(control => control.getClientRects().length).map(control => {
      const bounds = control.getBoundingClientRect();
      return { label: control.getAttribute('aria-label') || control.textContent.trim(), left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom };
    });
    return { width: innerWidth, scrollWidth: document.documentElement.scrollWidth, top: rect.top, bottom: rect.bottom, controls };
  });
  assert.ok(mobileHeader.scrollWidth <= mobileHeader.width, 'Mobile Docs has no horizontal overflow');
  assert.ok(mobileHeader.controls.every(control => control.left >= 0 && control.right <= mobileHeader.width && control.top >= mobileHeader.top && control.bottom <= mobileHeader.bottom), 'Mobile header controls fit within the header');
  await mobilePage.screenshot({ path: '.work/global-theme/docs-bmw-dark-390.png' });
  const mobileTrigger = mobilePage.getByRole('button', { name: /Choose page theme:/ });
  await mobileTrigger.click();
  await mobilePage.getByRole('searchbox', { name: 'Search page themes', exact: true }).waitFor({ state: 'visible' });
  const mobileMenu = await mobilePage.getByRole('dialog', { name: 'Choose a page theme', exact: true }).boundingBox();
  assert.ok(mobileMenu && mobileMenu.x >= 0 && mobileMenu.x + mobileMenu.width <= 390 && mobileMenu.y >= 0 && mobileMenu.y + mobileMenu.height <= 844, 'Mobile theme menu fits within the viewport');
  await mobilePage.screenshot({ path: '.work/global-theme/docs-bmw-dark-390-picker.png' });
  await mobilePage.keyboard.press('Escape');
  assert.equal(await mobilePage.getByRole('dialog', { name: 'Choose a page theme', exact: true }).count(), 0);
  assert.ok(await mobileTrigger.evaluate(node => document.activeElement === node), 'Closing the picker returns keyboard focus');
  await mobile.close();

  const blocked = await browser.newContext({ viewport: { width: 1728, height: 1000 }, reducedMotion: 'reduce' });
  await blocked.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } }));
  const linked = await blocked.newPage();
  linked.on('pageerror', error => errors.push(error.message));
  await linked.goto(origin + '/?page-theme=bmw&mode=dark', { waitUntil: 'networkidle' });
  await linked.locator('.desktop-navigation').getByRole('link', { name: 'Docs', exact: true }).click();
  await expectPalette(linked, 'bmw', 'dark');
  await linked.getByRole('navigation', { name: 'Footer navigation', exact: true }).getByRole('link', { name: 'Showcase', exact: true }).click();
  await expectPalette(linked, 'bmw', 'dark');
  await linked.locator('.desktop-navigation').getByRole('link', { name: 'Resources', exact: true }).click();
  await expectPalette(linked, 'bmw', 'dark');
  await linked.goBack({ waitUntil: 'networkidle' });
  await expectPalette(linked, 'bmw', 'dark');
  await linked.getByRole('button', { name: /Choose page theme:/ }).click();
  await linked.locator('.theme-default-choice').click();
  assert.equal(await linked.locator('html').getAttribute('data-page-theme'), null);
  await linked.locator('.desktop-navigation').getByRole('link', { name: 'Docs', exact: true }).click();
  assert.equal(await linked.locator('html').getAttribute('data-page-theme'), null, 'Explicit default survives navigation without storage');
  assert.equal(new URL(linked.url()).searchParams.get('page-theme'), 'eidova-default');
  await blocked.close();
  assert.deepEqual(errors, []);
  await mkdir('.work/global-theme', { recursive: true });
  await writeFile('.work/global-theme/report.json', JSON.stringify({ status: 'PASS', checks, hookSync: true, persistence: true, blockedStorageNavigation: true, originalSpecimenIsolation: true, mobileHeader, mobileMenu }, null, 2));
  console.log('Global themes pass all four routes in both modes, same-page hook synchronization, saved selection, blocked-storage navigation and original specimen isolation.');
  }
} finally { await browser.close(); }
