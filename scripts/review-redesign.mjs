import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';
import { browserLaunchOptions } from './verification-config.mjs';
import { prepareLazyImages, assertImagesDecoded } from './overhaul-image-readiness.mjs';
import AxeBuilder from '@axe-core/playwright';
import { sitePalettes } from '../src/design-catalog.ts';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const output = '.work/redesign';
const routes = ['/', '/playground', '/resources', '/docs'];
const catalogThemes = JSON.parse(await readFile('src/catalog-themes.json', 'utf8'));
const { tools } = JSON.parse(await readFile('src/showcase-data.json', 'utf8'));
const normalizeFont = value => value.replace(/["']/g, '').replace(/\s+/g, ' ').trim();
await mkdir(output, { recursive: true });
const browser = await chromium.launch(browserLaunchOptions());
const errors = [], views = [];

try {
  for (const width of [390, 1440, 1728]) for (const mode of ['light', 'dark']) for (const route of routes) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, colorScheme: 'light', reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + route + '?mode=' + mode + '&page-theme=eidova-default', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('html').getAttribute('data-theme'), mode);
    assert.equal(await page.locator('html').getAttribute('data-brand'), 'eidova-cosmic');
    assert.equal(await page.locator('html').getAttribute('data-design-system'), 'cosmic');
    assert.equal(await page.locator('.page-theme-picker').count(), route === '/playground' ? 1 : 0);
    assert.equal(await page.locator('a[href*="/showcase"], a[href="/studio"]').count(), 0);
    const defaultPalette = sitePalettes[mode];
    const defaultFonts = { ...defaultPalette.tokens, ...defaultPalette.siteOverrides };
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim()), defaultFonts['--font-sans']);
    assert.equal(normalizeFont(await page.locator('h1').first().evaluate(node => getComputedStyle(node).fontFamily)), normalizeFont(defaultFonts['--font-display']));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route + ': reflow at ' + width);
    if (route === '/') {
      await page.getByRole('heading', { name: 'Build websites worth looking at.', exact: true }).waitFor();
      await page.locator('#connect').getByRole('group', { name: 'Client', exact: true }).waitFor();
      await expect(page.locator('.theme-wall-track')).toHaveCount(3);
      await expect(page.getByRole('link', { name: 'Browse 452 themes', exact: true })).toBeVisible();
      await expect(page.locator('.home-kicker, .theme-wall-toggle')).toHaveCount(0);
      assert.equal(await page.locator('.theme-wall-track').first().evaluate(node => getComputedStyle(node).animationName), 'none');
      await expect(page.locator('.home-stats')).toContainText('452');
      assert.equal(await page.locator('.home-stats > div').count(), 3);
      assert.equal(await page.locator('#directions, .lsp-shortlist').count(), 0);
      await expect(page.locator('.home-stats')).toContainText('1,174');
      await page.locator('main').getByRole('link', { name: 'Connect your agent', exact: true }).waitFor();
      await expect(page.locator('.lustre-edition')).toHaveCount(5);
      assert.equal(await page.getByText(/publicly available|remain local to Eidova/).count(), 0);
      assert.equal(new URL(await page.locator('.lustre-index-links a:first-child').getAttribute('href'), origin).pathname, '/playground');
      assert.equal(await page.locator('#theme-reveal').count(), 0);
      assert.equal(await page.locator('.hero-stage, .hero-index').count(), 0);
      assert.equal(await page.locator('.lsp-orbit, .lsp-satellite').count(), 0);
    } else if (route === '/playground') {
      await page.locator('#playground').waitFor();
      await page.getByRole('heading', { name: 'Compare in context.', exact: true }).waitFor();
      assert.equal(await page.locator('.pg-inspector').count(), 0);
      await page.locator('#theme-catalog').waitFor();
      assert.equal(await page.locator('iframe[title="Interactive component preview"]').getAttribute('sandbox'), 'allow-scripts');
    } else if (route === '/docs') {
      await page.getByRole('heading', { name: 'The manual.', exact: true }).waitFor();
      assert.equal(await page.locator('.docs-tool-list > li').count(), 0);
      await expect(page.locator('details').filter({ has: page.getByText(`Browse all ${tools.length} tools`, { exact: true }) })).toHaveJSProperty('open', false);
    } else {
      await page.getByRole('heading', { name: 'Resources', exact: true }).waitFor();
      assert.equal(await page.locator('.resource-list > li').count(), 16);
    }
    await prepareLazyImages(page);
    await assertImagesDecoded(page);
    const violations = (await new AxeBuilder({ page }).exclude('iframe').analyze()).violations;
    views.push({ route, width, mode, violations });
    await page.screenshot({ path: output + '/' + width + '-' + mode + '-' + (route === '/' ? 'home' : route.slice(1)) + '.png' });
    await context.close();
  }

  const motionContext = await browser.newContext({ viewport: { width: 1246, height: 694 }, reducedMotion: 'no-preference' });
  const motionPage = await motionContext.newPage();
  await motionPage.goto(origin + '/?mode=dark&page-theme=eidova-default', { waitUntil: 'networkidle' });
  await expect(motionPage.locator('.home-kicker, .theme-wall-toggle')).toHaveCount(0);
  assert.equal(await motionPage.locator('.theme-wall-track').first().evaluate(node => getComputedStyle(node).animationName), 'none');
  await prepareLazyImages(motionPage);
  await assertImagesDecoded(motionPage);
  await motionPage.screenshot({ path: output + '/1246-dark-landing.png' });
  await motionContext.close();

  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', acceptDownloads: true });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  for (const route of routes) {
    await page.goto(origin + route, { waitUntil: 'networkidle' });
    for (const width of [320, 600, 768, 1024]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route + ': reflow at ' + width);
    }
    await page.evaluate(() => document.documentElement.style.fontSize = '200%');
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route + ': 200% text at ' + width);
    }
    await page.evaluate(() => document.documentElement.style.fontSize = '');
  }

  const endpoint = (process.env.WEBSITE_EXPECTED_MCP_URL || 'https://eidova-mcp.vercel.app/mcp').replace(/\/$/, '');
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: {
    writeText: async text => { window.copiedClientSetup = text; },
  } }));
  const checkClientSetup = async () => {
    const clients = page.getByRole('group', { name: 'Client', exact: true });
    await clients.getByRole('button', { name: 'Claude Code', exact: true }).press('Enter');
    await expect(page.getByLabel('Claude Code setup', { exact: true })).toContainText(endpoint);
    for (const name of ['Codex', 'Claude Code', 'Cursor', 'VS Code', 'Server URL']) {
      await clients.getByRole('button', { name, exact: true }).click();
      await expect(clients.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByLabel(name + ' setup', { exact: true })).toContainText(endpoint);
      await expect(page.getByRole('button', { name: new RegExp('^Copy ' + name, 'i') })).toBeVisible();
    }
    await page.getByRole('button', { name: 'Copy server URL', exact: true }).press('Enter');
    await expect(page.getByText('Copied to clipboard.', { exact: true })).toBeVisible();
    assert.equal(await page.evaluate(() => window.copiedClientSetup), endpoint);
  };
  await page.goto(origin + '/?mode=light&page-theme=eidova-default', { waitUntil: 'networkidle' });
  const inspectTheme = page.getByRole('button', { name: 'Explore Eidova Design Almanac', exact: true });
  await inspectTheme.click();
  const themeDialog = page.getByRole('dialog', { name: 'Eidova Design Almanac', exact: true });
  await expect(themeDialog).toBeVisible();
  const previewLink = themeDialog.getByRole('link', { name: 'Open website preview ↗', exact: true });
  const sourceLink = themeDialog.getByRole('link', { name: 'Inspect source and licenses ↗', exact: true });
  assert.equal(new URL(await previewLink.getAttribute('href'), origin).searchParams.get('view'), 'preview');
  assert.equal(new URL(await sourceLink.getAttribute('href'), origin).searchParams.get('resource'), 'recent-i50sj5g');
  await page.keyboard.press('Escape');
  await expect(themeDialog).toBeHidden();
  await expect(inspectTheme).toBeFocused();
  assert.equal(await page.getByLabel('Your design notes', { exact: true }).count(), 0);
  await page.getByRole('button', { name: 'Spatial', exact: true }).click();
  await expect(page.locator('.lustre-edition')).toHaveCount(2);
  await page.getByRole('button', { name: 'All featured', exact: true }).click();
  await expect(page.locator('.lustre-edition')).toHaveCount(5);
  await page.setViewportSize({ width: 390, height: 1000 });
  const menu = page.locator('.mobile-menu');
  await menu.locator('summary').click();
  await menu.locator('summary').press('Escape');
  await expect(menu).toHaveJSProperty('open', false);
  await menu.locator('summary').click();
  await inspectTheme.focus();
  await inspectTheme.press('Escape');
  await expect(menu).toHaveJSProperty('open', false);
  await expect(menu.locator('summary')).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.route('**/themes/recent-i50sj5g.webp*', route => route.abort());
  await inspectTheme.click();
  await expect(themeDialog).toBeVisible();
  // Force a new image instance so the failure state is verified independently of cache.
  await page.reload({ waitUntil: 'networkidle' });
  await inspectTheme.click();
  await expect(themeDialog.getByText('Eidova Design Almanac preview could not load.', { exact: true })).toBeVisible();
  await page.unroute('**/themes/recent-i50sj5g.webp*');
  await themeDialog.getByRole('button', { name: 'Retry image', exact: true }).click();
  await expect(themeDialog.locator('.theme-image')).toHaveAttribute('data-state', 'ready');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('button button').count(), 0);
  await checkClientSetup();
  await page.locator('.desktop-navigation').getByRole('link', { name: 'Playground', exact: true }).click();
  assert.equal(new URL(page.url()).pathname, '/playground');
  assert.equal(new URL(page.url()).searchParams.get('page-theme'), 'eidova-default');
  assert.equal(new URL(page.url()).searchParams.get('mode'), 'light');
  await page.locator('#playground').waitFor();
  const preview = page.frameLocator('iframe[title="Interactive component preview"]');
  await expect(preview.locator('.block')).toHaveCount(8);
  for (const kind of ['buttons', 'card', 'form', 'table', 'tabs', 'accordion', 'dialog', 'metrics']) await expect(preview.locator('.block-' + kind)).toHaveCount(1);
  assert.equal(await page.locator('.pg-inspector, .pg-source, .pg-bottom-bar').count(), 0);
  assert.equal(await page.getByRole('button', { name: /Copy HTML|Download HTML|^HTML$/ }).count(), 0);
  assert.equal(await preview.locator('[data-edit], .module-edit').count(), 0);
  const form = preview.locator('.block-form');
  const workspace = form.getByLabel('Workspace name', { exact: true });
  const email = form.getByLabel('Email address', { exact: true });
  await form.getByRole('button', { name: 'Save workspace', exact: true }).click();
  assert.ok(await workspace.evaluate(input => input.validity.valueMissing));
  await workspace.fill('Sunday studio');
  await email.fill('invalid-email');
  await form.getByRole('button', { name: 'Save workspace', exact: true }).click();
  assert.ok(await email.evaluate(input => input.validity.typeMismatch));
  await email.fill('studio@example.com');
  await form.getByRole('button', { name: 'Save workspace', exact: true }).click();
  await expect(form.getByRole('status')).toHaveText('Workspace saved in this preview. No data was sent.');
  const activity = preview.getByRole('tab', { name: 'Activity', exact: true });
  const overview = preview.getByRole('tab', { name: 'Overview', exact: true });
  await overview.focus();
  await overview.press('ArrowRight');
  await expect(activity).toHaveAttribute('aria-selected', 'true');
  await activity.press('Home');
  await expect(overview).toHaveAttribute('aria-selected', 'true');
  const question = preview.locator('.questions details').first();
  await expect(question).toHaveJSProperty('open', true);
  await question.locator('summary').click();
  await expect(question).toHaveJSProperty('open', false);
  await question.locator('summary').press('Space');
  await expect(question).toHaveJSProperty('open', true);
  await preview.getByRole('button', { name: 'Open dialog', exact: true }).click();
  const dialog = preview.getByRole('dialog', { name: 'A moment to focus', exact: true });
  await expect(dialog).toBeVisible();
  await dialog.press('Escape');
  await expect(dialog).toBeHidden();
  await page.getByRole('button', { name: 'Mobile', exact: true }).click();
  const mobileFrame = await page.locator('iframe[title="Interactive component preview"]').boundingBox();
  assert.ok(mobileFrame && mobileFrame.width <= 375);
  await page.getByRole('button', { name: 'Desktop', exact: true }).click();
  assert.equal(await page.locator('.pg-appearance, #pg-body-font, #pg-heading-font').count(), 0);
  await page.goto(origin + '/playground?mode=light&page-theme=arc', { waitUntil: 'networkidle' });
  await page.locator('#playground').waitFor();
  const arcFonts = { ...catalogThemes.arc.modes.light.tokens, ...catalogThemes.arc.modes.light.siteOverrides };
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim()), sitePalettes.light.tokens['--font-sans']);
  assert.equal(normalizeFont(await page.locator('.pg-intro h1').evaluate(node => getComputedStyle(node).fontFamily)), normalizeFont(sitePalettes.light.tokens['--font-display']));
  await expect(preview.locator('.block')).toHaveCount(8);
  assert.equal(normalizeFont(await preview.locator('body').evaluate(node => getComputedStyle(node).fontFamily)), normalizeFont(arcFonts['--font-sans']));
  assert.equal(normalizeFont(await preview.locator('.block h2').first().evaluate(node => getComputedStyle(node).fontFamily)), normalizeFont(arcFonts['--font-display']));
  await preview.locator('body').evaluate(node => node.ownerDocument.fonts.ready);
  assert.ok(await preview.locator('body').evaluate(node => [...node.ownerDocument.fonts].some(font => font.family === 'Inter' && font.status === 'loaded')));
  await page.goto(origin + '/playground?mode=light&page-theme=glassmorphic-dark', { waitUntil: 'networkidle' });
  await expect(preview.locator('.block')).toHaveCount(8);
  await preview.locator('body').evaluate(node => node.ownerDocument.fonts.ready);
  assert.ok(await preview.locator('body').evaluate(node => [...node.ownerDocument.fonts].some(font => font.family === 'Geist' && font.status === 'loaded')));

  await page.goto(origin + '/docs?mode=light&page-theme=eidova-default', { waitUntil: 'networkidle' });
  await checkClientSetup();
  for (const name of ['1. Connect Eidova', '2. Plan the website', '3. Build and review', 'A complete visual direction']) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  await expect(page.locator('pre[aria-label="Starter prompt"]')).toContainText(/choose (?:a )?suitable theme/i);
  await expect(page.locator('pre[aria-label="Starter prompt"]')).toContainText('get-website-blueprint');
  await expect(page.locator('pre[aria-label="Starter prompt"]')).toContainText('research-web-reference');
  await page.goto(origin + '/docs?mode=light&page-theme=vercel', { waitUntil: 'networkidle' });
  await expect(page.locator('pre[aria-label="Starter prompt"]')).toContainText('vercel');
  const toolDirectory = page.locator('details').filter({ has: page.getByText(`Browse all ${tools.length} tools`, { exact: true }) });
  await expect(toolDirectory).toHaveJSProperty('open', false);
  await toolDirectory.locator(':scope > summary').click();
  await expect(page.locator('.docs-tool-list > li')).toHaveCount(tools.length);
  const toolSearch = page.getByRole('searchbox', { name: 'Search tools', exact: true });
  await toolSearch.fill('inspect-spacing');
  assert.equal(await page.locator('.docs-tool-list > li').count(), 1);
  await page.getByLabel('Parameters for inspect-spacing', { exact: true }).click();
  await toolSearch.fill('');
  await page.getByRole('combobox', { name: 'Tool category', exact: true }).selectOption({ label: 'Icons' });
  assert.equal(await page.locator('.docs-tool-list > li').count(), 4);
  await context.close();

  const systemContext = await browser.newContext({ colorScheme: 'dark' });
  const systemPage = await systemContext.newPage();
  await systemPage.goto(origin, { waitUntil: 'networkidle' });
  assert.equal(await systemPage.locator('html').getAttribute('data-theme'), 'dark');
  await systemPage.emulateMedia({ colorScheme: 'light' });
  await systemPage.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  await systemContext.close();
  await writeFile(output + '/accessibility.json', JSON.stringify({ origin, views, errors, homeAndSetup: true, allEightComponents: true, themeTypography: true, previewInteractions: true, noBuilderOrExport: true, docsAndSetup: true, reflow: true, textZoom: true }, null, 2));
  console.log(JSON.stringify({ views: views.length, violations: views.flatMap(view => view.violations.map(rule => ({ route: view.route, width: view.width, mode: view.mode, id: rule.id, impact: rule.impact, targets: rule.nodes.map(node => node.target) }))), errors }));
  assert.deepEqual(errors, []);
  assert.ok(views.every(view => view.violations.length === 0));
} finally { await browser.close(); }
