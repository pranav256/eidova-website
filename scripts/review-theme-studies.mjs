import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';
import { browserLaunchOptions } from './verification-config.mjs';
import { requireNextProduction } from './overhaul-public-contracts.mjs';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const output = resolve(process.env.THEME_STUDY_EVIDENCE_DIR || '.work/theme-studies');
const { buildId } = await requireNextProduction({ origin });
const { entries } = JSON.parse(await readFile('public/theme-assets/index.json', 'utf8'));
const requested = process.env.THEME_STUDY_IDS?.split(',');
const selected = requested ? entries.filter(entry => requested.includes(entry.id)) : entries.filter(entry => entry.id !== 'ferrari');
if (requested) assert.equal(selected.length, new Set(requested).size);
const views = process.env.THEME_STUDY_SAMPLE === '1' ? [1440, 768, 390].flatMap(width => ['dark', 'light'].map(mode => [width, mode])) : [[1440, 'dark'], [390, 'light']];
const browser = await chromium.launch(browserLaunchOptions());
const report = { buildId, requested: selected.map(entry => entry.id), checks: [], errors: [], started: new Date().toISOString() };
await mkdir(output, { recursive: true });
try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  let errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const entry of selected) {
    for (const [width, mode] of views) {
      const key = entry.id + '-' + width + '-' + mode;
      errors = [];
      let result;
      try {
        await page.setViewportSize({ width, height: 1000 });
        const response = await page.goto(origin + '/?theme=' + entry.id + '&mode=' + mode);
        assert.equal(response.status(), 200);
        await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-theme-readiness', 'ready');
        await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-appearance', mode);
        await expect(page.locator('.theme-study')).toHaveAttribute('data-study-state', 'ready');
        await page.evaluate(() => document.fonts.ready);
        const study = page.frameLocator('.theme-study iframe');
        await study.locator('body').evaluate(async () => { await document.fonts.ready; });
        await expect(study.locator('[data-study-root]').first()).toBeVisible();
        await expect(study.locator('html')).toHaveAttribute('data-study-paused', 'true');
        const geometry = await page.evaluate(() => {
          const h1 = document.querySelector('h1');
          const iframe = document.querySelector('.theme-study iframe');
          return { width: innerWidth, scrollWidth: document.documentElement.scrollWidth, title: h1?.textContent, titleRect: h1?.getBoundingClientRect().toJSON(), studyRect: iframe?.getBoundingClientRect().toJSON() };
        });
        const inner = await study.locator('body').evaluate(body => ({ scrollWidth: body.scrollWidth, width: innerWidth, roots: [...document.querySelectorAll('[data-study-root]')].map(root => ({ tag: root.tagName, id: root.id, height: root.getBoundingClientRect().height })), visibleControls: [...body.querySelectorAll('button,input,select')].filter(node => node.checkVisibility()).length, brokenImages: [...document.images].filter(image => image.checkVisibility() && image.complete && !image.naturalWidth).map(image => image.getAttribute('src')) }));
        await page.screenshot({ path: resolve(output, key + '.png'), animations: 'disabled' });
        assert.ok(geometry.scrollWidth <= width + 1, 'Page overflows ' + JSON.stringify(geometry));
        assert.ok(geometry.studyRect.width > 100 && geometry.studyRect.height >= 239, 'Study has no useful area.');
        assert.ok(inner.roots.some(root => root.height > 30), 'Study projection is empty.');
        assert.equal(inner.brokenImages.length, 0, 'Broken study images ' + JSON.stringify(inner.brokenImages));
        assert.equal(errors.length, 0, 'Page errors ' + JSON.stringify(errors));
        result = { key, id: entry.id, revision: entry.revision, width, mode, status: 'pass', geometry, inner, screenshot: key + '.png' };
      } catch (error) {
        result = { key, id: entry.id, revision: entry.revision, width, mode, status: 'fail', error: error.message, pageErrors: errors };
        await page.screenshot({ path: resolve(output, key + '-failed.png'), animations: 'disabled' }).catch(() => {});
        console.log('FAIL ' + key + ' ' + error.message.slice(0, 200));
      }
      report.checks.push(result);
      await writeFile(resolve(output, 'review.json'), JSON.stringify(report, null, 2));
    }
    console.log(entry.id + ' ' + report.checks.filter(check => check.id === entry.id).map(check => check.status).join('/'));
  }
  await context.close();
} finally {
  report.finished = new Date().toISOString();
  await writeFile(resolve(output, 'review.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
const failures = report.checks.filter(check => check.status === 'fail');
console.log(JSON.stringify({ buildId, entries: selected.length, views: report.checks.length, failures: failures.length }));
if (failures.length) process.exitCode = 1;
