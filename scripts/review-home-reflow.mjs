import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';
import { browserLaunchOptions } from './verification-config.mjs';
import { prepareLazyImages, assertImagesDecoded } from './overhaul-image-readiness.mjs';
import { requireNextProduction } from './overhaul-public-contracts.mjs';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const { buildId } = await requireNextProduction({ origin });
const browser = await chromium.launch(browserLaunchOptions());
const failures = [];
const measurements = [];
let cases = 0;
try {
  for (const theme of ['ant', 'arc', 'beam-custom', 'draft-deepsec-lab', 'kami', 'pacman', 'apple', 'recent-7acnr3e', 'eidova-default']) for (const mode of ['light', 'dark']) {
    const context = await browser.newContext({ baseURL: origin, reducedMotion: 'reduce', colorScheme: mode });
    try {
      const page = await context.newPage();
      await page.goto(`/?theme=${theme}&mode=${mode}`);
      const frame = page.locator('.site-theme-frame');
      await expect(frame).toHaveAttribute('data-theme-readiness', 'ready');
      await expect(frame).toHaveAttribute('data-site-theme', theme);
      await expect(frame).toHaveCSS('color-scheme', mode);
      if (theme !== 'eidova-default') await expect(page.locator('.theme-study')).toHaveAttribute('data-study-state', 'ready');
      for (const [width, root] of [[1728, 16], [1440, 16], [1246, 16], [954, 16], [390, 16], [390, 32], [320, 32]]) {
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
          const clippedControls = [...document.querySelectorAll('.theme-study figcaption button, .theme-study figcaption a')].filter(node => node.scrollWidth > node.clientWidth + 1 || node.getBoundingClientRect().right > innerWidth + 1).map(node => node.textContent);
          const study = document.querySelector('.theme-study iframe');
          return { count: values.length, split, studyWidth: study?.getBoundingClientRect().width, clippedControls, overflow: document.documentElement.scrollWidth > innerWidth };
        });
        cases++;
        measurements.push({ theme, mode, width, root, ...result });
        if (result.count !== 3 || result.split.length || result.overflow || result.clippedControls.length || (theme !== 'eidova-default' && !result.studyWidth)) {
          failures.push({ theme, mode, width, root, ...result });
        }
      }
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
if (process.env.THEME_STUDY_EVIDENCE_DIR) {
  await mkdir(process.env.THEME_STUDY_EVIDENCE_DIR, { recursive: true });
  await writeFile(resolve(process.env.THEME_STUDY_EVIDENCE_DIR, 'reflow.json'), JSON.stringify({ buildId, cases, measurements, failures }, null, 2));
}
console.log(JSON.stringify({ buildId, cases, failures }));
assert.equal(failures.length, 0);
