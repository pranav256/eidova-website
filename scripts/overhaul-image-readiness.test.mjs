import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from '@playwright/test';
import { browserLaunchOptions } from './verification-config.mjs';
import { assertImagesDecoded, prepareLazyImages } from './overhaul-image-readiness.mjs';

const pixel = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><path fill="#16a34a" d="M0 0h32v32H0z"/></svg>');
const options = browserLaunchOptions();
for (const software of [false, true]) {
  let browser;
  before(async () => { browser = await chromium.launch({ ...options,
    args: [...(options.args || []).filter(arg => arg !== '--disable-gpu'), ...(software ? ['--disable-gpu'] : [])] }); });
  after(async () => { await browser?.close(); });

  async function fixture(run, corrupt = false) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3,
      reducedMotion: 'reduce', serviceWorkers: 'block' });
    try {
      const page = await context.newPage();
      await page.setContent(`<!doctype html><style>html{scroll-behavior:smooth}body{margin:0;width:900px}#rail{width:250px;height:200px;overflow:auto;scroll-behavior:smooth}#rail>div{height:6000px}</style>
        <h1>Image readiness regression</h1><div style="height:6000px"></div><img id="lazy" loading="lazy" width="32" height="32" src="${pixel}">
        <div id="rail"><div></div><img id="nested" loading="lazy" width="32" height="32" src="${corrupt ? 'data:image/webp;base64,Y29ycnVwdA==' : pixel}"></div><div style="height:1000px"></div>`);
      await page.evaluate(() => scrollTo({ left: 87, top: 120, behavior: 'instant' }));
      await run(page);
    } finally { await context.close(); }
  }

  const position = page => page.evaluate(() => ({ x: scrollX, y: scrollY,
    railX: document.querySelector('#rail').scrollLeft, railY: document.querySelector('#rail').scrollTop,
    viewport: [innerWidth, innerHeight, devicePixelRatio], reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches }));

  test(`${software ? 'software' : 'GPU'}: strict gate red before activation, green with decoded pixels and restored scroll`, async t => {
    await fixture(async page => {
      const before = await position(page);
      const screenshot = await page.screenshot();
      await assert.rejects(assertImagesDecoded(page), /Image decode timed out/);
      t.diagnostic('RED: original strict gate timed out on a real offscreen lazy image at 2000ms');
      await prepareLazyImages(page);
      await assertImagesDecoded(page);
      assert.deepEqual(await position(page), before);
      assert.deepEqual(before.viewport, [390, 844, 3]);
      assert.equal(before.reducedMotion, true);
      assert.ok(screenshot.equals(await page.screenshot()), 'Initial viewport screenshot pixels are restored');
      const pixels = await page.locator('img').evaluateAll(images => images.map(image => {
        const canvas = document.createElement('canvas'); canvas.width = canvas.height = 32;
        const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
        return { rgba: [...ctx.getImageData(16, 16, 1, 1).data], loading: image.loading, complete: image.complete, width: image.naturalWidth };
      }));
      for (const image of pixels) assert.deepEqual(image, { rgba: [22, 163, 74, 255], loading: 'lazy', complete: true, width: 32 });
      t.diagnostic('GREEN: all original lazy images have exact green pixels; viewport screenshot/scroll/nested scroll/DPR/reduced motion unchanged');
    });
  });

  test(`${software ? 'software' : 'GPU'}: corrupt image remains red and scroll/attributes restore on preparation error`, async t => {
    await fixture(async page => {
      const before = await position(page);
      const screenshot = await page.screenshot();
      const imagesBefore = await page.locator('img').evaluateAll(images => images.map(image => image.outerHTML));
      await assert.rejects(prepareLazyImages(page), /data:image\/webp;base64,Y29ycnVwdA==/);
      assert.deepEqual(await position(page), before);
      assert.deepEqual(await page.locator('img').evaluateAll(images => images.map(image => image.outerHTML)), imagesBefore);
      assert.ok(screenshot.equals(await page.screenshot()));
      await assert.rejects(assertImagesDecoded(page), /data:image\/webp;base64,Y29ycnVwdA==/);
      t.diagnostic('RED retained: corrupt source rejects both preparation and final gate; original and nested scroll restored after failure');
    }, true);
  });

  test(`${software ? 'software' : 'GPU'}: hidden duplicate lazy elements decode actual cached pixels without changing layout`, async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3,
      reducedMotion: 'reduce', serviceWorkers: 'block' });
    try {
      const page = await context.newPage();
      const requests = [];
      await page.route('https://image-readiness.test/*.svg', route => {
        requests.push(route.request().url());
        return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><path fill="#16a34a" d="M0 0h32v32H0z"/></svg>' });
      });
      await page.route('https://image-readiness.test/', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Image readiness fixture</title>' }));
      await page.goto('https://image-readiness.test/');
      // Chromium can finish cached duplicates before a hidden lazy image becomes visible.
      await page.setContent(`<style>body{margin:0}#rail{height:120px;width:180px;overflow:hidden}#spacer{height:4000px}.absent{display:none}</style>
        <img id="loaded" width="32" height="32" src="/seed.svg">
        <div class="absent">
          <img loading="lazy" width="32" height="32" src="/seed.svg">
          <img id="hidden" loading="lazy" width="32" height="32" src="/pending.svg">
        </div>
        <img id="own-hidden" class="absent" loading="lazy" width="32" height="32" src="/pending.svg">
        <div id="rail"><div id="spacer"></div><img id="clipped" loading="lazy" width="32" height="32" src="/seed.svg"></div>
        <div style="height:5000px"></div>`);
      await page.locator('#loaded').evaluate(image => image.decode());
      assert.equal(await page.locator('#hidden').evaluate(image => image.complete), false);
      assert.equal(await page.locator('#own-hidden').evaluate(image => image.complete), false);
      const state = () => page.evaluate(() => ({ scroll: [scrollX, scrollY], rail: [document.querySelector('#rail').scrollLeft, document.querySelector('#rail').scrollTop], images: [...document.images].map(image => ({ src: image.getAttribute('src'), loading: image.getAttribute('loading'), style: image.getAttribute('style'), rect: image.getBoundingClientRect().toJSON() })), hiddenDisplay: getComputedStyle(document.querySelector('.absent')).display }));
      const before = await state(); const screenshot = await page.screenshot();
      await prepareLazyImages(page);
      await assertImagesDecoded(page);
      assert.deepEqual(await state(), before);
      assert.ok(screenshot.equals(await page.screenshot()), 'Original rendered pixels remain unchanged');
      assert.deepEqual(new Set(requests.map(url => new URL(url).pathname)), new Set(['/seed.svg', '/pending.svg']));
      for (const image of await page.locator('img').all()) assert.deepEqual(await image.evaluate(element => {
        const canvas = document.createElement('canvas'); canvas.width = canvas.height = 32;
        const ctx = canvas.getContext('2d'); ctx.drawImage(element, 0, 0);
        return { complete: element.complete, size: [element.naturalWidth, element.naturalHeight], rgba: [...ctx.getImageData(16, 16, 1, 1).data] };
      }), { complete: true, size: [32, 32], rgba: [22, 163, 74, 255] });
    } finally { await context.close(); }
  });
}
