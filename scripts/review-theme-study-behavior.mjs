import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';
import { browserLaunchOptions } from './verification-config.mjs';
import { requireNextProduction } from './overhaul-public-contracts.mjs';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const output = resolve(process.env.THEME_STUDY_EVIDENCE_DIR || '.work/theme-study-behavior');
const { buildId } = await requireNextProduction({ origin });
const browser = await chromium.launch(browserLaunchOptions());
const report = { buildId, checks: [], views: [], errors: [] };
await mkdir(output, { recursive: true });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference', colorScheme: 'dark' });
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  async function open(id) {
    assert.equal((await page.goto(origin + '/?theme=' + id + '&mode=dark')).status(), 200);
    await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-theme-readiness', 'ready');
    await expect(page.locator('.theme-study')).toHaveAttribute('data-study-state', 'ready');
    await page.locator('.theme-study').scrollIntoViewIfNeeded();
    const frame = page.frameLocator('.theme-study iframe');
    await frame.locator('body').evaluate(async () => { await document.fonts.ready; });
    return frame;
  }
  const game = await open('pacman');
  await game.locator('#play').click();
  const parcel = () => game.locator('#box').getAttribute('style');
  let start = await parcel();
  await expect.poll(parcel).not.toBe(start);
  report.checks.push('Pacman original timed play changes the parcel position');
  await expect(page.getByRole('button', { name: /Pause motion|Run motion/ })).toHaveCount(0);
  await page.getByLabel('Website design settings', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Animation', exact: true }).selectOption('reduce');
  await page.keyboard.press('Escape');
  await page.locator('.theme-study').scrollIntoViewIfNeeded();
  await expect(game.locator('html')).toHaveAttribute('data-study-paused', 'true');
  start = await parcel();
  await page.waitForTimeout(1100);
  assert.equal(await parcel(), start);
  await page.getByLabel('Website design settings', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Animation', exact: true }).selectOption('system');
  await page.keyboard.press('Escape');
  await page.locator('.theme-study').scrollIntoViewIfNeeded();
  await expect.poll(parcel).not.toBe(start);
  report.checks.push('The Animation preference stops and resumes the original game timer');
  await page.locator('.site-theme-footer').scrollIntoViewIfNeeded();
  await expect(game.locator('html')).toHaveAttribute('data-study-paused', 'true');
  start = await parcel();
  await page.waitForTimeout(1100);
  assert.equal(await parcel(), start);
  await page.locator('.theme-study').scrollIntoViewIfNeeded();
  await expect.poll(parcel).not.toBe(start);
  report.checks.push('Offscreen suspension and return preserve the game state');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(game.locator('html')).toHaveAttribute('data-study-paused', 'true');
  await expect(page.locator('.theme-study figcaption button')).toHaveCount(0);
  await game.locator('select').selectOption('step');
  const cart = await game.locator('#cart').getAttribute('style');
  await game.locator('#left').focus();
  await page.keyboard.press('ArrowLeft');
  assert.notEqual(await game.locator('#cart').getAttribute('style'), cart);
  report.checks.push('Reduced motion suspends autoplay and preserves keyboard interaction');
  const lamp = await open('apple');
  await lamp.getByRole('button', { name: 'Exploded', exact: true }).click();
  await expect(lamp.locator('#lamp-art')).toHaveAttribute('data-view', 'exploded');
  await lamp.getByRole('button', { name: 'Form', exact: true }).click();
  await expect(lamp.locator('#lamp-art')).toHaveAttribute('data-view', 'form');
  report.checks.push('Apple assembled and exploded views operate inside the isolated study');
  const paper = await open('kami');
  await paper.getByRole('button', { name: 'Build my reading route', exact: true }).click();
  await expect(paper.locator('#route-text')).not.toHaveValue('');
  report.checks.push('Kami reading route form produces a real result');
  for (const id of ['kami', 'pacman', 'apple']) {
    for (const path of ['/components', '/foundations', '/themes', '/docs', '/resources', '/playground', '/setup']) {
      assert.equal((await page.goto(origin + path + '?theme=' + id + '&mode=dark')).status(), 200);
      await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-site-theme', id);
      await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-theme-readiness', 'ready');
      assert.ok(await page.locator('main h1').textContent());
    }
  }
  report.checks.push('All seven connected surfaces retain each of Kami, Pacman and Apple');
  await page.route('**/theme-studies/pacman?*', route => route.abort());
  await page.goto(origin + '/?theme=pacman&mode=dark');
  await expect(page.locator('.theme-study')).toHaveAttribute('data-study-state', 'error', { timeout: 20000 });
  await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-theme-readiness', 'ready');
  await page.unroute('**/theme-studies/pacman?*');
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.locator('.theme-study')).toHaveAttribute('data-study-state', 'ready');
  report.checks.push('Failed artwork request preserves the design and retry recovers in place');
  await context.close();
} finally {
  await writeFile(resolve(output, 'behavior.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
assert.equal(report.errors.length, 0, JSON.stringify(report.errors));
console.log(JSON.stringify(report));
