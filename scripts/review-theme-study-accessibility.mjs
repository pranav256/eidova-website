import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { browserLaunchOptions } from './verification-config.mjs';
import { requireNextProduction } from './overhaul-public-contracts.mjs';
const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const output = resolve(process.env.THEME_STUDY_EVIDENCE_DIR || '.work/theme-study-accessibility');
const { buildId } = await requireNextProduction({ origin });
const browser = await chromium.launch(browserLaunchOptions());
const report = { buildId, scope: 'Study host controls and sandbox policy; original iframe content is excluded from axe', checks: [], states: [], errors: [] };
await mkdir(output, { recursive: true });
try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  async function capture(name) {
    const state = await page.locator('.theme-study').evaluate(root => {
      const nodes = [root, ...root.querySelectorAll('*')].filter(node => node.checkVisibility() && node.getBoundingClientRect().width && node.getBoundingClientRect().height);
      const ids = new Map(nodes.map((node, index) => [node, 'study-' + index]));
      return {
        viewport: { width: innerWidth, height: innerHeight, devicePixelRatio },
        captureCoverage: { totalEligibleElements: nodes.length, capturedElements: nodes.length, truncated: false },
        elements: nodes.map(node => {
          const box = node.getBoundingClientRect(), style = getComputedStyle(node);
          return { id: ids.get(node), parentId: ids.get(node.parentElement), tag: node.tagName.toLowerCase(), role: node.getAttribute('role') || undefined, label: node.tagName === 'IFRAME' ? node.title : node.textContent.trim().slice(0, 80), interactive: node.matches('button,a,iframe'), rect: { x: box.x, y: box.y, width: box.width, height: box.height }, clientWidth: node.clientWidth, clientHeight: node.clientHeight, scrollWidth: node.scrollWidth, scrollHeight: node.scrollHeight, style: { display: style.display, position: style.position, flexDirection: style.flexDirection, flexWrap: style.flexWrap, alignItems: style.alignItems, justifyContent: style.justifyContent, rowGap: parseFloat(style.rowGap) || 0, columnGap: parseFloat(style.columnGap) || 0, overflowX: style.overflowX, overflowY: style.overflowY } };
        }),
      };
    });
    report.states.push({ name, ...state });
  }
  if (!process.env.THEME_STUDY_ERROR_ONLY) for (const id of ['kami', 'pacman', 'apple', 'arc', 'brutalism', 'recent-7acnr3e']) for (const mode of ['dark', 'light']) {
    for (const width of [1440, 1728, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(origin + '/?theme=' + id + '&mode=' + mode);
      await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-appearance', mode);
      await expect(page.locator('.theme-study')).toHaveAttribute('data-study-state', 'ready');
      if (id === 'kami' && width === 1440) {
        const gap = await page.locator('.desktop-navigation').evaluate(node => parseFloat(getComputedStyle(node).columnGap));
        assert.ok(gap >= 20, 'Kami navigation keeps readable link spacing.');
      }
      await page.locator('.theme-study').scrollIntoViewIfNeeded();
      const fonts = await page.locator('.theme-study').evaluate(async node => { await document.fonts.ready; return { family: getComputedStyle(node).fontFamily, loaded: [...document.fonts].filter(face => face.status === 'loaded').map(face => face.family) }; });
      const scan = await new AxeBuilder({ page }).include('.theme-study').exclude('iframe').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      report.checks.push({ id, mode, width, fonts, violations: scan.violations, incomplete: scan.incomplete });
      await capture(id + '-ready-' + mode);
      await page.locator('.theme-study').screenshot({ path: resolve(output, id + '-' + width + '-' + mode + '.png') });
      const source = page.locator('.theme-study figcaption a');
      await source.focus();
      await expect(source).toBeFocused();
    }
  }
  await page.goto(origin + '/?theme=kami&mode=dark');
  await expect(page.locator('.theme-study')).toHaveAttribute('data-study-state', 'ready');
  const escapedRequests = [];
  await page.route('**/*study-probe*', route => { escapedRequests.push(route.request().url()); return route.fulfill({ status: 204 }); });
  const isolation = await page.frameLocator('.theme-study iframe').locator('body').evaluate(async (body, origin) => {
    let parentBlocked = false;
    try { void window.parent.document; } catch { parentBlocked = true; }
    const form = document.createElement('form');
    form.action = origin + '/__study_form_probe__?study-probe=form';
    body.append(form);
    form.submit();
    form.remove();
    let fetchBlocked = false;
    try { await fetch(origin + '/api/health?study-probe=network'); } catch { fetchBlocked = true; }
    return { origin: window.origin, parentBlocked, fetchBlocked };
  }, origin);
  await page.waitForTimeout(100);
  assert.deepEqual(isolation, { origin: 'null', parentBlocked: true, fetchBlocked: true });
  assert.deepEqual(escapedRequests, []);
  report.isolation = { ...isolation, escapedRequests };
  for (const mode of ['dark', 'light']) {
    await page.route('**/theme-studies/kami?*', route => route.abort());
    await page.goto(origin + '/?theme=kami&mode=' + mode);
    await expect(page.locator('.theme-study')).toHaveAttribute('data-study-state', 'error', { timeout: 20000 });
    for (const width of [1440, 1728, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.locator('.theme-study').scrollIntoViewIfNeeded();
      const scan = await new AxeBuilder({ page }).include('.theme-study').exclude('iframe').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      report.checks.push({ id: 'kami', state: 'error', mode, width, violations: scan.violations, incomplete: scan.incomplete });
      const source = await page.locator('.theme-study-feedback a').boundingBox();
      assert.ok(source.height >= 44, 'The recovery source link keeps a touch-sized target.');
      await capture('kami-error-' + mode);
      await page.locator('.theme-study').screenshot({ path: resolve(output, 'error-' + width + '-' + mode + '.png') });
    }
    await page.unroute('**/theme-studies/kami?*');
    await page.getByRole('button', { name: 'Try again', exact: true }).click();
    await expect(page.locator('.theme-study')).toHaveAttribute('data-study-state', 'ready');
  }
  await context.close();
} finally {
  await writeFile(resolve(output, 'accessibility.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
const blocking = report.checks.flatMap(check => check.violations.filter(item => ['critical', 'serious'].includes(item.impact)));
console.log(JSON.stringify({ buildId, views: report.checks.length, blocking: blocking.length, errors: report.errors.length }));
assert.equal(report.errors.length, 0);
assert.equal(blocking.length, 0);
