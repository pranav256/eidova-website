import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';
import brand from '../src/brand.json' with { type: 'json' };
import { browserLaunchOptions } from './verification-config.mjs';
import { requireNextProduction } from './overhaul-public-contracts.mjs';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const output = resolve(process.env.BRAND_EVIDENCE_DIR || '.work/brand');
const { buildId } = await requireNextProduction({ origin });
const browser = await chromium.launch(browserLaunchOptions());
const checked = [];
await mkdir(output, { recursive: true });
try {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 1000 } });
  for (const route of ['/', '/foundations', '/components', '/themes', '/themes/kami', '/playground', '/docs', '/resources', '/setup']) {
    const page = await context.newPage();
    assert.equal((await page.goto(origin + route + '?theme=ferrari&mode=dark')).status(), 200);
    await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-theme-readiness', 'ready');
    for (const wordmark of await page.locator('.wordmark').all()) await expect(wordmark).toHaveText(brand.name);
    assert.ok((await page.title()).includes(brand.name));
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', brand.name);
    const image = await page.locator('link[rel="icon"]').getAttribute('href');
    assert.equal(new URL(image, origin).pathname, brand.logo);
    const mask = await page.locator('.site-header .brand-emblem').evaluate(element => getComputedStyle(element).maskImage);
    assert.ok(mask.includes(brand.logo));
    if (route === '/') await page.screenshot({ path: resolve(output, 'identity.png') });
    checked.push(route);
    await page.close();
  }
  for (const route of ['/AGENTS.md', '/llms.txt']) {
    const response = await fetch(origin + route);
    assert.equal(response.status, 200);
    assert.ok((await response.text()).includes(brand.name));
    checked.push(route);
  }
  const social = await fetch(origin + brand.socialImage);
  assert.equal(social.status, 200);
  assert.ok(social.headers.get('content-type').includes('image/png'));
  const bytes = Buffer.from(await social.arrayBuffer());
  assert.equal(bytes.readUInt32BE(16), 1200);assert.equal(bytes.readUInt32BE(20), 630);
  await writeFile(resolve(output, 'social.png'), bytes);
  const favicon = await fetch(origin + '/favicon.ico', { redirect: 'manual' });
  assert.equal(new URL(favicon.headers.get('location'), origin).pathname, brand.logo);
  await writeFile(resolve(output, 'brand-check.json'), JSON.stringify({ buildId, name: brand.name, logo: brand.logo, checked, social: { width: 1200, height: 630, bytes: bytes.length } }, null, 2));
  console.log(JSON.stringify({ buildId, name: brand.name, checked: checked.length, logo: brand.logo, socialImage: true }));
} finally { await browser.close(); }
