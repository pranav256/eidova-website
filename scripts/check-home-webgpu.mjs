import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { browserLaunchOptions } from './verification-config.mjs';
import { requireNextProduction } from './overhaul-public-contracts.mjs';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const { buildId } = await requireNextProduction({ origin });
const options = browserLaunchOptions();
// This check needs the adapter disabled by the Windows full-page screenshot workaround.
options.args = options.args?.filter(arg => arg !== '--disable-gpu');
const browser = await chromium.launch(options);
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.draws = 0;
    if (!navigator.gpu) return;
    const submit = GPUQueue.prototype.submit;
    GPUQueue.prototype.submit = function (commands) {
      submit.call(this, commands);
      window.draws++;
    };
    const request = GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice = async function (...args) {
      return window.studyDevice = await request.apply(this, args);
    };
  });
  await page.goto(origin);
  const plate = page.locator('.study-plate');
  const image = plate.locator('img');
  const canvas = plate.locator('canvas');
  const draws = () => page.evaluate(() => window.draws);
  await page.getByRole('button', { name: 'Next study' }).press('Enter');
  await expect(image).toHaveAttribute('src', '/optics/fold.webp');
  const width = await image.evaluate(async img => { await img.decode(); return img.naturalWidth; });
  assert.ok(width > 0);
  await plate.hover();
  await expect(image).toHaveCSS('opacity', '1');
  assert.equal(await draws(), 0);
  assert.ok(await page.evaluate(async () => !!(await navigator.gpu?.requestAdapter())), 'This check requires a real WebGPU adapter');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(canvas).toBeVisible({ timeout: 15000 });
  await expect(image).toHaveCSS('opacity', '0');
  const first = await draws();
  assert.ok(first > 0);
  await plate.hover({ position: { x: 80, y: 120 } });
  await expect.poll(draws).toBeGreaterThan(first);
  const idle = await page.evaluate(async () => {
    const frames = async count => { while (count--) await new Promise(requestAnimationFrame); };
    await frames(40);
    const settled = window.draws;
    await frames(12);
    return [settled, window.draws];
  });
  assert.equal(idle[0], idle[1], 'The GPU must stop drawing at rest');
  await page.evaluate(() => window.studyDevice.destroy());
  await expect(canvas).toHaveCount(0);
  await expect(image).toHaveCSS('opacity', '1');
  assert.equal(await image.evaluate(img => img.naturalWidth), width);
  assert.deepEqual(errors, []);
  console.log({ buildId, first, idle, deviceLossFallback: true });
} finally {
  await browser.close();
}
