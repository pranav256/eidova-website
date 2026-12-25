import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { browserLaunchOptions } from './verification-config.mjs';
import { prepareLazyImages, assertImagesDecoded } from './overhaul-image-readiness.mjs';
import { requireNextProduction } from './overhaul-public-contracts.mjs';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const { buildId } = await requireNextProduction({ origin });
const browser = await chromium.launch(browserLaunchOptions());
const failures = [];
let cases = 0;
try {
  for (const theme of ['ant', 'arc', 'beam-custom', 'draft-deepsec-lab', 'eidova-default']) for (const mode of ['light', 'dark']) {
    const context = await browser.newContext({ baseURL: origin, reducedMotion: 'reduce', colorScheme: mode });
    try {
      const page = await context.newPage();
      await page.goto(`/?theme=${theme}&mode=${mode}`);
      const frame = page.locator('.site-theme-frame');
      await expect(frame).toHaveAttribute('data-theme-readiness', 'ready');
      await expect(frame).toHaveAttribute('data-site-theme', theme);
      await expect(frame).toHaveCSS('color-scheme', mode);
      for (const [width, root] of [[1440, 16], [390, 16], [390, 32], [320, 32]]) {
        await page.setViewportSize({ width, height: 844 });
        await page.evaluate(size => { document.documentElement.style.fontSize = size + 'px'; }, root);
        await prepareLazyImages(page);
        await assertImagesDecoded(page);
        const result = await page.evaluate(() => {
          const values = [...document.querySelectorAll('.home-stats dd')];
          const split = values.filter(node => {
            const range = document.createRange();
            range.selectNodeContents(node);
            const lines = range.getClientRects(), box = node.parentElement.getBoundingClientRect();
            return lines.length !== 1 || lines[0].left < box.left - 1 || lines[0].right > box.right + 1;
          }).map(node => node.textContent);
          const images = [...document.querySelectorAll('.theme-wall-track img')].filter(img => img.getClientRects().length);
          const wall = document.querySelector('.theme-wall').getBoundingClientRect();
          const cropped = images.some(img => img.getBoundingClientRect().bottom > wall.bottom + 1);
          return { count: values.length, split, images: images.length, cropped, overflow: document.documentElement.scrollWidth > innerWidth };
        });
        cases++;
        const strip = theme === 'beam-custom' || theme === 'draft-deepsec-lab';
        if (result.count !== 3 || result.split.length || result.overflow || (strip && result.images !== (width <= 768 ? 3 : 5)) || (theme === 'arc' && (result.images !== 3 || result.cropped))) {
          failures.push({ theme, mode, width, root, ...result });
        }
      }
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
console.log(JSON.stringify({ buildId, cases, failures }));
assert.equal(failures.length, 0);
