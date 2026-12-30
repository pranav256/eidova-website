import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { browserLaunchOptions } from './verification-config.mjs';
import { requireNextProduction } from './overhaul-public-contracts.mjs';
import { prepareLazyImages } from './overhaul-image-readiness.mjs';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const output = resolve(process.env.FERRARI_EVIDENCE_DIR || '.work/ferrari');
const { buildId } = await requireNextProduction({ origin });
const options = browserLaunchOptions();
options.args = options.args?.filter(arg => arg !== '--disable-gpu');
const browser = await chromium.launch(options);
const report = { buildId, checks: [], views: [], errors: [], accessibility: [], spacing: [] };
await mkdir(output, { recursive: true });

async function open(context, path = '/?theme=ferrari&mode=dark') {
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  page.setDefaultTimeout(15000);
  assert.equal((await page.goto(origin + path)).status(), 200);
  await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-theme-readiness', 'ready');
  await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-appearance', new URL(path, origin).searchParams.get('mode') || 'dark');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByLabel('Website design settings', { exact: true })).toHaveCSS('color', 'rgb(250, 249, 246)');
  return page;
}

async function capture(page, name, fullPage = false) {
  const path = `${name}.png`;
  await page.screenshot({ path: resolve(output, path), fullPage, animations: 'disabled' });
  report.views.push({ name, path, viewport: page.viewportSize(), fullPage });
}

async function geometry(page) {
  const result = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
    brokenImages: [...document.images].filter(image => image.checkVisibility() && image.complete && !image.naturalWidth).map(image => image.src),
    tinyControls: [...document.querySelectorAll('.ferrari-opening button,.ferrari-opening input,.ferrari-edition button')].filter(element => element.checkVisibility()).map(element => ({ text: element.getAttribute('aria-label') || element.textContent, height: element.getBoundingClientRect().height })).filter(element => element.height < 43.5) }));
  assert.ok(result.scrollWidth <= result.width + 1, JSON.stringify(result));
  assert.deepEqual(result.brokenImages, []);
  assert.deepEqual(result.tinyControls, []);
}

async function spacing(page, mode) {
  const state = await page.evaluate(mode => {
    const eligible = [...document.querySelectorAll('header,header nav,main section,main h1,main h2,main p,main button,main input,main label,main .ferrari-edition,main .ferrari-sculpture-plate,main .ferrari-specimen,main .ferrari-actions,main .ferrari-numbers,main .ferrari-process li,footer,footer nav')].filter(element => element.checkVisibility() && !element.closest('details:not([open]) > :not(summary)'));
    return { name: mode, viewport: { width: innerWidth, height: innerHeight, devicePixelRatio }, captureCoverage: { capturedElements: eligible.length, totalEligibleElements: eligible.length, truncated: false }, elements: eligible.map((element, i) => {
      const rect = element.getBoundingClientRect(), style = getComputedStyle(element);
      return { id: 'element-' + i, tag: element.tagName.toLowerCase(), label: (element.getAttribute('aria-label') || element.textContent || '').trim().slice(0,60), interactive: element.matches('button,input'), rect: { x: rect.x, y: rect.y + scrollY, width: rect.width, height: rect.height }, clientWidth: element.clientWidth, scrollWidth: element.scrollWidth, style: { display: style.display, rowGap: parseFloat(style.rowGap) || 0, columnGap: parseFloat(style.columnGap) || 0 } };
    }) };
  }, mode);
  report.spacing.push(state);
}

try {
  if (!process.env.FERRARI_FINISH_ONLY) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference', recordVideo: { dir: resolve(output, 'recordings'), size: { width: 1440, height: 1000 } } });
  await context.addInitScript(() => {
    if (!navigator.gpu) return;
    const request = GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice = async function (...args) { return window.sculptureDevice = await request.apply(this, args); };
  });
  const recordingStart = Date.now();
  const page = await open(context);
  const plate = page.locator('.ferrari-sculpture-plate');
  await expect(plate.locator('canvas')).toBeVisible({ timeout: 25000 });
  await expect(plate).toHaveAttribute('data-renderer', 'webgpu');
  await expect.poll(() => plate.getAttribute('data-draws')).toBeTruthy();
  const draws = () => plate.evaluate(root => Number(root.dataset.draws));
  await expect(page.getByRole('button', { name: /Pause engine|Run engine/ })).toHaveCount(0);
  const initialDraws = await draws();
  const motionStart = (Date.now() - recordingStart) / 1000;
  const crop = await plate.boundingBox();
  const firstMovingFrame = await plate.locator('canvas').screenshot();
  await page.waitForTimeout(4000);
  const secondMovingFrame = await plate.locator('canvas').screenshot();
  assert.notDeepEqual(firstMovingFrame, secondMovingFrame, 'Running mechanism must change the painted frame');
  assert.ok(await draws() > initialDraws + 3, 'Engine must animate without a click');
  report.video = { file: 'engine-live.webm', motionStart, crop };
  await capture(page, 'engine-autoplay');
  report.checks.push({ automaticMotion: true, paintedMotion: true });
  await plate.evaluate(root => { root.dataset.running = 'false'; root.dispatchEvent(new Event('engine-running')); });
  await page.waitForTimeout(900);
  const idle = [await draws()];
  await page.waitForTimeout(300);
  idle.push(await draws());
  assert.equal(idle[0], idle[1], 'Demand rendering must settle when motion is suspended');
  await capture(page, 'home-webgpu-1440');
  const still = await plate.locator('canvas').screenshot({ path: resolve(output, 'sculpture.png') });
  if (process.env.FERRARI_STILL_PATH) await writeFile(resolve(process.env.FERRARI_STILL_PATH), still);
  await plate.evaluate(root => { root.dataset.running = 'true'; root.dispatchEvent(new Event('engine-running')); });
  const first = await draws();
  const rotation = page.getByRole('slider', { name: 'Rotate engine' });
  await rotation.press('ArrowRight');
  await expect(rotation).toHaveAttribute('aria-valuenow', '28');
  await expect.poll(draws).toBeGreaterThan(first);
  const bounds = await plate.boundingBox();
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width / 2 + 100, bounds.y + bounds.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(rotation).toHaveAttribute('aria-valuenow', '68');
  await expect(plate).not.toHaveAttribute('data-dragging');
  await rotation.press('End');
  await rotation.press('ArrowRight');
  await expect(rotation).toHaveAttribute('aria-valuenow', '180');
  await rotation.press('Home');
  await rotation.press('ArrowLeft');
  await expect(rotation).toHaveAttribute('aria-valuenow', '-180');
  await rotation.press('ArrowRight');
  await page.waitForTimeout(600);
  await capture(page, 'sculpture-keyboard');
  await page.locator('.ferrari-process').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const offscreen = await draws();
  await page.waitForTimeout(250);
  assert.equal(await draws(), offscreen, 'GPU must stop offscreen');
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.evaluate(() => window.scrollTo(0,0));
  await expect.poll(draws).toBeGreaterThan(offscreen);
  await page.waitForTimeout(600);
  const returned = await draws();
  await page.waitForTimeout(250);
  assert.ok(await draws() > returned, 'Engine must resume automatic motion after offscreen resize');
  await capture(page, 'sculpture-after-resize');
  await page.evaluate(() => window.sculptureDevice.destroy());
  await expect(plate.locator('canvas')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Retry graphics' })).toBeVisible();
  await page.getByRole('button', { name: 'Retry graphics' }).click();
  await expect(plate.locator('canvas')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(plate.locator('canvas')).toHaveCount(0);
  await expect(page.getByRole('slider', { name: 'Rotate engine' })).toHaveCount(0);
  await capture(page, 'home-reduced-motion-1440');
  report.checks.push({ webgpu: true, idle, offscreenSuspension: true, keyboardRotation: true, pointerRotation: true, rotationBounds: true, deviceLossFallback: true, retry: true, reducedMotion: true });
  await context.close();
  await page.video().saveAs(resolve(output, 'engine-live.webm'));

  for (const mode of ['dark', 'light']) {
    const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 1000 } });
    for (const width of [390, 768, 1440, 1728]) {
      const page = await open(context, `/?theme=ferrari&mode=${mode}`);
      await page.setViewportSize({ width, height: width < 500 ? 844 : 1000 });
      await prepareLazyImages(page);
      await geometry(page);
      await spacing(page, mode);
      await capture(page, `home-${mode}-${width}`, true);
      const audit = await new AxeBuilder({ page }).analyze();
      report.accessibility.push({ mode, width, violations: audit.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target) })) });
      assert.deepEqual(audit.violations.map(v => v.id), [], `${mode}/${width} accessibility`);
      await page.close();
    }
    for (const route of ['components', 'foundations', 'themes', 'docs', 'resources', 'playground', 'setup']) {
      const page = await open(context, `/${route}?theme=ferrari&mode=${mode}`);
      await geometry(page);
      await capture(page, `${route}-${mode}-1440`);
      await page.setViewportSize({ width: 390, height: 844 });
      await geometry(page);
      await capture(page, `${route}-${mode}-390`);
      if (route === 'components') {
        const audit = await new AxeBuilder({ page }).analyze();
        report.accessibility.push({ mode, width: 390, route, violations: audit.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })) });
        assert.deepEqual(audit.violations.map(v => v.id), [], `${mode} components accessibility`);
      }
      await page.close();
    }
    const page = await open(context, `/?theme=ferrari&mode=${mode}`);
    await page.getByRole('link', { name: 'Explore 452 themes' }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe('/themes');
    assert.equal(new URL(page.url()).searchParams.get('theme'), 'ferrari');
    await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-presentation', 'ferrari-01');
    await expect(page.getByRole('searchbox', { name: 'Search themes' })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Give ideas form.' })).toBeVisible();
    await page.locator('.ferrari-edition').filter({ has: page.locator('a[href^="/themes/kami?"]') }).getByRole('button').click();
    await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-site-theme', 'kami');
    await expect(page.locator('.ferrari-opening')).toHaveCount(0);
    await page.goBack();
    await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-site-theme', 'ferrari');
    await expect(page.locator('.ferrari-opening')).toBeVisible();
    report.checks.push({ mode, themeApplicationAndHistory: true, connectedRoutes: 7 });
    await context.close();
  }
  }
  const noGpuContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await noGpuContext.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }));
  const noGpu = await open(noGpuContext);
  const fallback = noGpu.locator('.ferrari-sculpture-plate');
  await expect(fallback).toHaveAttribute('data-renderer', 'webgl2');
  await expect(noGpu.getByRole('slider', { name: 'Rotate engine' })).toBeVisible();
  await expect(noGpu.getByRole('button', { name: /Pause engine|Run engine/ })).toHaveCount(0);
  const fallbackDraws = Number(await fallback.getAttribute('data-draws'));
  await expect.poll(async () => Number(await fallback.getAttribute('data-draws'))).toBeGreaterThan(fallbackDraws + 2);
  await noGpu.getByLabel('Website design settings', { exact: true }).click();
  await noGpu.getByRole('combobox', { name: 'Animation', exact: true }).selectOption('reduce');
  await noGpu.keyboard.press('Escape');
  await expect(fallback.locator('canvas')).toHaveCount(0);
  await noGpu.waitForTimeout(300);
  const stopped = await fallback.getAttribute('data-draws');
  await noGpu.waitForTimeout(300);
  assert.equal(await fallback.getAttribute('data-draws'), stopped);
  await noGpu.getByLabel('Website design settings', { exact: true }).click();
  await noGpu.getByRole('combobox', { name: 'Animation', exact: true }).selectOption('system');
  await noGpu.keyboard.press('Escape');
  await expect(fallback).toHaveAttribute('data-renderer', 'webgl2');
  await capture(noGpu, 'webgl2-fallback-390', true);
  await noGpu.evaluate(() => document.querySelector('.ferrari-sculpture-plate canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await expect(fallback.locator('canvas')).toHaveCount(0);
  await noGpu.getByRole('button', { name: 'Retry graphics' }).click();
  await expect(fallback).toHaveAttribute('data-renderer', 'webgl2');
  report.checks.push({ webgl2Fallback: true, automaticMotion: true, motionPreferenceStopsRendering: true, contextLossRecovery: true });
  await noGpuContext.close();
  const noGraphicsContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await noGraphicsContext.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', { value: undefined });
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) { return ['webgl2', 'webgpu'].includes(kind) ? null : context.call(this, kind, ...args); };
  });
  const noGraphics = await open(noGraphicsContext);
  await expect(noGraphics.locator('.ferrari-sculpture-plate canvas')).toHaveCount(0);
  await expect(noGraphics.getByRole('slider', { name: 'Rotate engine' })).toHaveCount(0);
  await expect(noGraphics.locator('.ferrari-sculpture img')).toBeVisible();
  await expect(noGraphics.getByRole('link', { name: 'Explore 452 themes' })).toBeVisible();
  await capture(noGraphics, 'home-no-gpu-390', true);
  report.checks.push({ graphicsUnavailable: true });
  await noGraphicsContext.close();

  const keyboard = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  const controls = await open(keyboard);
  const settings = controls.getByLabel('Website design settings', { exact: true });
  await settings.press('Enter');
  await expect(controls.locator('.design-menu')).toHaveAttribute('open', '');
  await controls.keyboard.press('Tab');
  const appearance = controls.getByRole('combobox', { name: 'Appearance' });
  await expect(appearance).toBeFocused();
  await appearance.selectOption('light');
  await expect(controls.locator('.site-theme-frame')).toHaveAttribute('data-appearance', 'light');
  await controls.keyboard.press('Escape');
  await expect(settings).toBeFocused();
  const menu = controls.locator('.mobile-menu summary');
  await menu.press('Enter');
  await controls.keyboard.press('Tab');
  await expect(controls.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Foundations' })).toBeFocused();
  await controls.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await settings.press('Enter');
  await controls.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('Denied for recovery test'); } } }));
  await controls.getByRole('button', { name: 'Copy design link' }).click();
  await expect(controls.getByRole('textbox', { name: 'Design link' })).toBeVisible();
  await expect(controls.locator('.site-theme-status')).toHaveText('Select and copy this link.');
  await capture(controls, 'clipboard-recovery-390');
  await controls.keyboard.press('Escape');
  await controls.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await geometry(controls);
  const clipped = await controls.evaluate(() => [...document.querySelectorAll('h1,h2,p,button,a,label,.brand-name')].filter(element => element.checkVisibility() && !element.closest('details:not([open]) > :not(summary)') && element.scrollWidth > element.clientWidth + 2 && getComputedStyle(element).display !== 'inline').map(element => ({ text: element.textContent.trim().slice(0,60), client: element.clientWidth, scroll: element.scrollWidth })));
  assert.deepEqual(clipped, [], '200% text must remain readable');
  const fragmented = await controls.evaluate(() => {
    const broken = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) {
      const element = node.parentElement;
      if (!element?.checkVisibility() || element.closest('script,style,svg,pre,code,textarea,.sr-only,details:not([open]) > :not(summary)')) continue;
      for (const word of node.textContent.matchAll(/\S+/g)) {
        const range = document.createRange(); range.setStart(node, word.index); range.setEnd(node, word.index + word[0].length);
        const rows = new Set([...range.getClientRects()].filter(rect => rect.width > 0).map(rect => Math.round(rect.y)));
        if (rows.size > 1) broken.push(word[0]);
      }
    }
    return broken;
  });
  assert.deepEqual(fragmented, [], '200% text must not split words or numeric values');
  await capture(controls, 'home-text-200-390', true);
  report.checks.push({ keyboardSettings: true, keyboardMenu: true, text200: true, clipboardDeniedRecovery: true });
  await keyboard.close();

  const recovery = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 1000 } });
  const pending = await open(recovery);
  let release;
  const blocked = new Promise(resolve => { release = resolve; });
  await pending.route('**/theme-assets/kami/**/*.css', async route => { await blocked; await route.abort(); });
  const kami = pending.locator('.ferrari-edition').filter({ has: pending.locator('a[href^="/themes/kami?"]') }).getByRole('button');
  await kami.click();
  await expect(kami).toHaveAttribute('aria-busy', 'true');
  await expect(pending.locator('.site-theme-frame')).toHaveAttribute('data-site-theme', 'ferrari');
  await capture(pending, 'theme-loading');
  release();
  await expect(pending.locator('.site-theme-error')).toBeVisible();
  await expect(pending.locator('.site-theme-frame')).toHaveAttribute('data-site-theme', 'ferrari');
  await capture(pending, 'theme-error');
  await pending.unroute('**/theme-assets/kami/**/*.css');
  await kami.click();
  await expect(pending.locator('.site-theme-frame')).toHaveAttribute('data-site-theme', 'kami');
  await expect(pending.locator('.site-theme-error')).toHaveCount(0);
  report.checks.push({ loadingKeepsCurrentDesign: true, failedThemeKeepsCurrentDesign: true, retryTheme: true });
  const empty = await open(recovery, '/themes?theme=ferrari&mode=dark&q=zzzz-no-matching-eidova-theme');
  await expect(empty.getByText('No matching themes', { exact: false })).toBeVisible();
  await empty.getByRole('link', { name: 'Clear filters' }).click();
  await expect(empty.getByRole('searchbox', { name: 'Search themes' })).toHaveValue('');
  await expect(empty.locator('.site-theme-frame')).toHaveAttribute('data-site-theme', 'ferrari');
  report.checks.push({ emptyCatalogRecovery: true });
  await recovery.close();
  assert.deepEqual(report.errors, []);
} finally {
  await writeFile(resolve(output, process.env.FERRARI_FINISH_ONLY ? 'finish.json' : 'review.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
console.log(JSON.stringify({ buildId, checks: report.checks, views: report.views.length, errors: report.errors.length }));
