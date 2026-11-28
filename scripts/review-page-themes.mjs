import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { browserLaunchOptions, mcpFile } from './verification-config.mjs';
import AxeBuilder from '@axe-core/playwright';
import { themeHtml } from '../src/theme-html.ts';
import { createThemeSimilarityIndex } from '../src/theme-similarity.ts';
const { measureTextContrast } = await import(mcpFile('scripts/browser-contrast.mjs').href);

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const previewOnly = process.argv.includes('--preview-only');
const themes = JSON.parse(await readFile('src/catalog-themes.json', 'utf8'));
const consolidations = JSON.parse(await readFile('src/theme-consolidations.json', 'utf8'));
const families = JSON.parse(await readFile('src/design-families.json', 'utf8')).filter(family => Object.hasOwn(themes, family.representative));
const designSystems = JSON.parse(await readFile('src/resource-catalog.json', 'utf8')).entries.filter(entry => entry.kind === 'design-systems');
assert.ok(designSystems.length > 0);
assert.equal(Object.keys(themes).length, 110, 'Only approved themes have selectable page palettes');
const sourceSystems = new Map(designSystems.map(entry => [entry.id, entry]));
const catalogThemes = Object.fromEntries(Object.entries(themes).map(([id, theme]) => [id, { ...theme, id, license: sourceSystems.get(id)?.license ?? theme.license }]));
const paletteOwners = Object.fromEntries(Object.entries(themes).map(([id], index, entries) => [id, entries.slice(0, index).find(([other]) => JSON.stringify(themes[other].modes) === JSON.stringify(themes[id].modes))?.[0] ?? id]));
const uniquePaletteCount = Object.keys(themes).filter(id => paletteOwners[id] === id).length;
const similarity = createThemeSimilarityIndex(catalogThemes);
const sourceSnapshot = JSON.stringify(themes);
const samples = Object.fromEntries(Object.entries(catalogThemes).map(([id, theme]) => [id, Object.fromEntries(['light', 'dark'].map(mode => [mode, themeHtml(theme, mode)]))]));
assert.equal(JSON.stringify(themes), sourceSnapshot, 'Generating samples preserves source tokens and metadata');
const csvFor = pairs => ['Theme A,Theme B,Estimated similarity,Exact palette,Accents,Surfaces,Text,Fonts,Corners', ...pairs.map(pair => [themes[pair.a].title, themes[pair.b].title, pair.score, pair.exact, pair.breakdown.accents, pair.breakdown.surfaces, pair.breakdown.text, pair.breakdown.typography, pair.breakdown.corners].map(value => '"' + String(value).replaceAll('"', '""') + '"').join(','))].join('\r\n');
async function downloadContent(download) {
  const stream = await download.createReadStream();
  assert.ok(stream, 'The download has readable content');
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}
async function downloadBy(button, page, filename, expected) {
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
  assert.equal(download.suggestedFilename(), filename);
  assert.equal(await downloadContent(download), expected, filename + ': downloaded bytes match the displayed source');
}
const originalUrl = id => {
  const family = families.find(family => family.representative === id || family.variants.includes(id));
  if (family) return '/?specimen=' + family.representative;
  const url = new URL(themes[id].sourcePreviewUrl, origin);
  return url.pathname + url.search;
};
const browser = await chromium.launch(browserLaunchOptions());
const errors = [];
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 1000 }, colorScheme: 'light', reducedMotion: 'reduce', acceptDownloads: true });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin + '/?mode=light&page-theme=eidova-default', { waitUntil: 'networkidle' });
  const search = page.getByRole('searchbox', { name: 'Search themes', exact: true });
  const rows = page.locator('.theme-list > .theme-row');
  const more = page.getByRole('button', { name: 'Show more themes', exact: true });
  const live = page.locator('#theme-live-preview');
  const liveTitle = live.locator('#live-preview-title');
  const inspect = id => page.locator('.theme-row h3').getByRole('button', { name: 'View theme: ' + themes[id].title, exact: true });
  async function selectInline(id) {
    await search.fill(themes[id].title);
    await inspect(id).click();
    await page.waitForFunction(title => document.querySelector('#live-preview-title')?.textContent === title, themes[id].title);
  }
  async function openSelected(id) {
    const button = live.getByRole('button', { name: 'Preview & HTML: ' + themes[id].title, exact: true });
    await button.click();
    const dialog = page.getByRole('dialog', { name: themes[id].title + ' preview', exact: true });
    await dialog.waitFor();
    await page.waitForFunction(() => document.activeElement?.id === 'component-preview-title');
    return { button, dialog };
  }
  await rows.nth(11).waitFor();
  assert.equal(await rows.count(), 12, 'The catalog starts with twelve compact rows');
  assert.equal(await page.locator('.theme-card').count(), 0, 'The list does not render a different mockup for every theme');
  assert.equal(await live.locator('iframe').count(), 1, 'Only the selected theme has a live sample');
  assert.equal(await page.locator('.theme-list iframe, .theme-list img').count(), 0, 'Rows contain compact swatches, not duplicate previews');
  assert.equal(await page.locator('.theme-row-actions [aria-haspopup="dialog"]').count(), 0, 'The selected sample owns the full-preview action');
  await more.click();
  assert.equal(await rows.count(), 24, 'Show more adds twelve themes');
  await search.fill('BMW');
  assert.ok(await rows.count() <= 12, 'Search resets the visible limit');
  await search.fill('Material');
  assert.equal(await rows.first().locator('.theme-inspect').getAttribute('aria-label'), 'View theme: Material', 'An exact theme title ranks first');
  await search.fill('');
  assert.equal(await rows.count(), 12, 'Clearing search restores the initial set');
  await more.click();
  await page.getByRole('button', { name: 'Dark base', exact: true }).click();
  const darkOwners = Object.entries(themes).filter(([id, theme]) => paletteOwners[id] === id && theme.scheme === 'dark').length;
  assert.equal(await rows.count(), Math.min(12, darkOwners));
  assert.equal(await page.locator('.themes .result-count').textContent(), 'Showing ' + Math.min(12, darkOwners) + ' of ' + darkOwners + ' themes');
  await page.getByRole('button', { name: 'All themes', exact: true }).click();
  await page.getByRole('button', { name: 'Show all themes', exact: true }).click();
  assert.equal(await rows.count(), uniquePaletteCount, 'Browsing includes every retained theme');
  assert.equal(await more.count(), 0, 'Pagination ends after the final palette');
  const visibleNames = await page.locator('.theme-row h3 .theme-inspect').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label').slice('View theme: '.length)));
  const aliasNames = await page.locator('.theme-aliases button').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label').slice('View theme: '.length)));
  assert.equal(new Set(visibleNames).size, uniquePaletteCount);
  assert.deepEqual([...new Set([...visibleNames, ...aliasNames])].sort(), Object.values(themes).map(theme => theme.title).sort(), 'All retained theme names are selectable');
  for (const [id, owner] of Object.entries(paletteOwners)) if (owner !== id) assert.deepEqual(themes[id].modes, themes[owner].modes);
  const comparison = page.locator('.theme-comparison');
  assert.equal(await comparison.getAttribute('open'), null, 'Thousands of similarity pairs are disclosed on request');
  assert.match(await comparison.locator('summary').textContent(), new RegExp(similarity.pairs.length.toLocaleString() + ' pairs'));
  await comparison.locator('summary').click();
  assert.equal(await comparison.locator('tbody tr').count(), 20);
  await comparison.getByRole('button', { name: 'Show more matches', exact: true }).click();
  assert.equal(await comparison.locator('tbody tr').count(), 40, 'Similarity results also page in small batches');
  await downloadBy(comparison.getByRole('button', { name: 'Download matching pairs (CSV)', exact: true }), page, 'eidova-similar-themes.csv', csvFor(similarity.pairs));
  const isolatedId = 'template-html-ppt-dracula';
  await search.fill(isolatedId);
  assert.equal(await rows.count(), 1);
  const isolatedPairs = similarity.pairs.filter(pair => pair.a === isolatedId || pair.b === isolatedId);
  assert.match(await comparison.locator('summary').textContent(), new RegExp(isolatedPairs.length.toLocaleString() + ' pairs'));
  await downloadBy(comparison.getByRole('button', { name: 'Download matching pairs (CSV)', exact: true }), page, 'eidova-similar-themes.csv', csvFor(isolatedPairs));
  await comparison.locator('summary').click();

  await search.fill('Linear');
  await page.getByRole('button', { name: 'Apply to site: Linear Quality', exact: true }).click();
  assert.equal(await page.locator('html').getAttribute('data-page-theme'), 'linear-quality');
  assert.equal(await liveTitle.textContent(), 'Linear Quality', 'Applying a theme also inspects that theme');
  for (const width of [390, 1440, 1728]) {
    await page.setViewportSize({ width, height: 1000 });
    await search.fill('');
    const showAll = page.getByRole('button', { name: 'Show all themes', exact: true });
    if (await showAll.count()) await showAll.click();
    const listSize = await page.locator('.theme-list').evaluate(node => ({ client: node.clientHeight, content: node.scrollHeight }));
    assert.ok(listSize.content > listSize.client, 'The list scrolls internally at ' + width);
    assert.ok(listSize.client <= (width <= 640 ? 320 : 528) + 2, 'The theme browser stays bounded at ' + width);
    const owner = rows.filter({ has: page.getByRole('button', { name: 'View theme: Artistic', exact: true }) });
    await inspect('artistic').click();
    assert.equal(await liveTitle.textContent(), 'Artistic', 'Selecting a retained theme updates the preview');
    assert.equal(await owner.getAttribute('data-inspected'), 'true');
    assert.equal(await inspect('artistic').getAttribute('aria-pressed'), 'true');
    const liveFrame = live.locator('iframe');
    assert.equal(await liveFrame.getAttribute('title'), 'Artistic live HTML sample');
    assert.equal(await liveFrame.getAttribute('sandbox'), 'allow-scripts allow-forms');
    assert.equal(await liveFrame.getAttribute('srcdoc'), samples.artistic[themes.artistic.scheme]);
    await page.frameLocator('#theme-live-preview iframe').getByRole('textbox', { name: 'Project name', exact: true }).fill('Local sample ' + width);
    assert.equal(await page.getByRole('dialog', { name: / preview$/ }).count(), 0, 'Selecting a row does not open a modal');
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), 'linear-quality', 'Inspecting preserves the applied site');
    if (width >= 1440) {
      const boxes = await page.locator('.theme-browser').evaluate(node => {
        const list = node.querySelector('.theme-browser-list').getBoundingClientRect(), sample = node.querySelector('.theme-live-preview').getBoundingClientRect();
        return { list: { right: list.right, top: list.top }, sample: { left: sample.left, top: sample.top } };
      });
      assert.ok(boxes.sample.left >= boxes.list.right && Math.abs(boxes.sample.top - boxes.list.top) < 2, 'List and selected sample sit beside each other at ' + width);
    }
    const { button, dialog } = await openSelected('artistic');
    const runtime = dialog.locator('iframe.theme-runtime-preview');
    assert.equal(await runtime.getAttribute('sandbox'), 'allow-scripts allow-forms', 'Local forms work without same-origin permission');
    assert.equal(await runtime.getAttribute('srcdoc'), samples.artistic[themes.artistic.scheme]);
    const sample = page.frameLocator('iframe.theme-runtime-preview');
    await sample.getByRole('textbox', { name: 'Project name', exact: true }).fill('Preview ' + width);
    await sample.getByRole('button', { name: 'Save sample', exact: true }).click();
    await sample.getByRole('status').getByText('Sample saved. Changes stay in this preview.', { exact: true }).waitFor();
    await sample.getByRole('textbox', { name: 'Project name', exact: true }).fill('Changed sample');
    await sample.getByRole('status').getByText('Try the controls. This is sample data.', { exact: true }).waitFor();
    await dialog.getByRole('button', { name: 'HTML source', exact: true }).click();
    assert.equal(await dialog.locator('pre[aria-label="Artistic HTML source"]').textContent(), samples.artistic[themes.artistic.scheme]);
    assert.ok(await dialog.getByRole('button', { name: 'Copy HTML', exact: true }).isVisible());
    await downloadBy(dialog.getByRole('button', { name: 'Download HTML', exact: true }), page, 'artistic.html', samples.artistic[themes.artistic.scheme]);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'HTML source reflows at ' + width);
    const related = dialog.locator('.theme-related');
    assert.equal(await related.getAttribute('open'), null);
    assert.match(await related.locator('summary').textContent(), new RegExp(similarity.matches('artistic').length + ' matches'));
    await related.locator('summary').click();
    const firstMatch = similarity.matches('artistic')[0];
    await related.getByRole('button', { name: firstMatch.title, exact: true }).click();
    const switched = page.getByRole('dialog', { name: firstMatch.title + ' preview', exact: true });
    await switched.locator('iframe.theme-runtime-preview').waitFor();
    assert.equal(await switched.getByRole('button', { name: 'HTML sample', exact: true }).getAttribute('aria-pressed'), 'true', 'Related selection resets the format to the common sample');
    await page.frameLocator('iframe.theme-runtime-preview').getByRole('textbox', { name: 'Project name', exact: true }).press('Escape');
    await switched.waitFor({ state: 'hidden' });
    assert.ok(await button.evaluate(node => node === document.activeElement), 'Closing after related selection restores the original trigger');
    assert.equal(new URL(page.url()).searchParams.get('preview'), null);
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), 'linear-quality');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'The browser reflows at ' + width);
  }

  await search.fill('Warm Editorial');
  assert.equal(await page.getByRole('button', { name: 'View theme: Warm Editorial', exact: true }).count(), 0, 'Retired aliases are absent from search choices');
  await selectInline('artistic');
  assert.equal(await rows.first().locator('.theme-inspect').getAttribute('aria-label'), 'View theme: Artistic');
  await selectInline('linear-quality');
  await live.getByRole('button', { name: 'Motion', exact: true }).click();
  assert.equal(await live.getByRole('button', { name: 'Motion', exact: true }).getAttribute('aria-pressed'), 'true');
  await live.locator('.motion-examples').waitFor();
  assert.equal(await live.locator('iframe').count(), 0, 'Motion replaces the selected interface sample');
  assert.equal(await page.locator('html').getAttribute('data-page-theme'), 'linear-quality');
  await live.getByRole('button', { name: 'Move across', exact: true }).click();
  assert.equal(await live.locator('.motion-marker.is-moved').count(), 1);
  assert.equal(await live.locator('.motion-marker').evaluate(node => node.getAnimations().length), 0, 'Reduced motion keeps the position sample static');
  await live.getByRole('button', { name: 'Move back', exact: true }).click();
  assert.equal(await live.locator('.motion-marker.is-moved').count(), 0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await live.getByRole('button', { name: 'Move across', exact: true }).click();
  assert.ok(await live.locator('.motion-marker').evaluate(node => node.getAnimations().some(animation => animation.playState === 'running')), 'The normal-motion example animates');
  await live.getByRole('button', { name: 'Move back', exact: true }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await live.getByRole('button', { name: 'Replay reveal', exact: true }).click();
  await live.locator('.motion-stagger.is-playing').waitFor();
  const expandable = live.getByRole('button', { name: 'Expandable details', exact: true });
  assert.equal(await expandable.getAttribute('aria-expanded'), 'false');
  await expandable.click();
  assert.equal(await expandable.getAttribute('aria-expanded'), 'true');
  assert.ok(await live.locator('.motion-source-links a').count() > 0, 'Motion demos link to their original source readers');
  for (const width of [390, 1440, 1728]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Motion reflows at ' + width);
    assert.deepEqual((await new AxeBuilder({ page }).include('#theme-live-preview').analyze()).violations, [], 'Motion accessibility at ' + width);
  }
  await live.getByRole('button', { name: 'Interface', exact: true }).click();
  await page.frameLocator('#theme-live-preview iframe').getByRole('textbox', { name: 'Project name', exact: true }).waitFor();

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const normal = await openSelected('linear-quality');
  const normalFrame = page.frameLocator('iframe.theme-runtime-preview');
  for (let attempt = 0; attempt < 3; attempt++) {
    await normalFrame.getByRole('textbox', { name: 'Project name', exact: true }).fill('Rapid edit ' + attempt);
    await normalFrame.getByRole('button', { name: 'Save sample', exact: true }).click();
    assert.equal(await normalFrame.getByRole('status').textContent(), 'Sample saved. Changes stay in this preview.');
    assert.ok(await normalFrame.getByRole('status').evaluate(node => node.getAnimations().length <= 1), 'Repeated saves do not stack feedback animations');
    await normalFrame.getByRole('textbox', { name: 'Project name', exact: true }).fill('Unsaved edit ' + attempt);
    assert.equal(await normalFrame.getByRole('status').textContent(), 'Try the controls. This is sample data.', 'Input during feedback resets the saved message');
  }
  await normal.dialog.getByRole('button', { name: 'Close preview', exact: true }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await selectInline('editorial-dark');
  const minimal = await openSelected('editorial-dark');
  await page.frameLocator('iframe.theme-runtime-preview').getByRole('textbox', { name: 'Project name', exact: true }).waitFor();
  await minimal.dialog.getByRole('button', { name: 'Original components', exact: true }).click();
  const frame = page.frameLocator('.specimen-frame');
  await frame.getByRole('textbox', { name: 'Workspace name', exact: true }).waitFor();
  await frame.getByRole('button', { name: 'Invite a member', exact: true }).click();
  await frame.getByRole('textbox', { name: 'Email address', exact: true }).press('Escape');
  await frame.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.equal(await frame.getByRole('dialog').count(), 0, 'Escape dismisses the nested specimen dialog first');
  assert.ok(await minimal.dialog.isVisible(), 'Dismissing a nested dialog preserves the outer preview');
  await frame.getByRole('textbox', { name: 'Workspace name', exact: true }).press('Escape');
  await minimal.dialog.waitFor({ state: 'hidden' });
  assert.ok(await minimal.button.evaluate(node => node === document.activeElement));
  for (const id of ['linear-quality', 'linear-quality', 'bmw', 'ferrari', 'lamborghini', 'brutalism', 'template-html-ppt-dracula']) {
    await selectInline(id);
    const { button, dialog } = await openSelected(id);
    const runtime = dialog.locator('iframe.theme-runtime-preview');
    assert.equal(await runtime.getAttribute('srcdoc'), samples[id][themes[id].scheme], id + ': exact theme and variant tokens reach the sample');
    await page.frameLocator('iframe.theme-runtime-preview').getByRole('textbox', { name: 'Project name', exact: true }).waitFor();
    const family = families.find(family => family.representative === id || family.variants.includes(id));
    if (family) {
      await dialog.getByRole('button', { name: 'Original components', exact: true }).click();
      await page.frameLocator('.specimen-frame').getByRole('textbox', { name: 'Workspace name', exact: true }).waitFor();
      assert.equal(await dialog.locator('.specimen-frame').getAttribute('src'), originalUrl(id), 'Explicit original view preserves the family specimen URL');
    } else if (themes[id].sourcePreviewUrl) {
      await dialog.getByRole('button', { name: 'Original design', exact: true }).click();
      await dialog.locator('iframe[data-preview-loaded="true"]').waitFor();
      assert.equal(await dialog.locator('iframe').getAttribute('src'), originalUrl(id), 'Explicit original view preserves source layout URL');
    } else {
      assert.equal(await dialog.getByRole('button', { name: /^Original (components|design)$/ }).count(), 0);
    }
    await dialog.getByRole('button', { name: 'HTML sample', exact: true }).click();
    assert.equal(await dialog.locator('iframe.theme-runtime-preview').getAttribute('srcdoc'), samples[id][themes[id].scheme]);
    await dialog.getByRole('button', { name: 'Use theme', exact: true }).click();
    assert.ok(await dialog.getByRole('button', { name: 'Copy agent prompt', exact: true }).isVisible());
    if (sourceSystems.has(id)) {
      const sourceLink = new URL(await dialog.getByRole('link', { name: 'Read source files', exact: true }).getAttribute('href'), origin);
      assert.equal(sourceLink.pathname, '/resources');
      assert.equal(sourceLink.searchParams.get('kind'), 'design-systems');
      assert.equal(sourceLink.searchParams.get('resource'), id);
    }
    if (family || themes[id].sourcePreviewUrl) assert.equal(await dialog.getByRole('link', { name: 'Open original preview', exact: true }).getAttribute('href'), originalUrl(id));
    await dialog.getByRole('button', { name: 'Close preview', exact: true }).click();
    assert.ok(await button.evaluate(node => node === document.activeElement));
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), 'linear-quality', 'Inspecting the original never applies it to the site');
  }

  const offline = await browser.newContext({ viewport: { width: 390, height: 1000 }, offline: true, reducedMotion: 'reduce' });
  const samplePage = await offline.newPage();
  const requests = [];
  samplePage.on('request', request => requests.push(request.url()));
  samplePage.on('pageerror', error => errors.push(error.message));
  const contracts = Object.entries(catalogThemes).flatMap(([id, theme]) => ['light', 'dark'].map(mode => ({ id, title: theme.title, mode, html: samples[id][mode], tokens: { ...theme.modes[mode].tokens, ...theme.modes[mode].siteOverrides } })));
  const invalidContracts = await samplePage.evaluate(contracts => contracts.flatMap(({ id, title, mode, html, tokens }) => {
    const parsed = new DOMParser().parseFromString(html, 'text/html'), problems = [];
    const check = (condition, label) => { if (!condition) problems.push(id + ' ' + mode + ': ' + label); };
    check(parsed.documentElement.lang === 'en', 'document language');
    check(parsed.title === title + ' — HTML sample', 'escaped document title');
    check(parsed.querySelectorAll('main').length === 1 && parsed.querySelectorAll('form').length === 1, 'single sample structure');
    check(parsed.querySelector('label[for="sample-project-name"]')?.textContent === 'Project name', 'visible input label');
    check(parsed.querySelector('#sample-project-name')?.hasAttribute('required'), 'native required input');
    check(parsed.querySelector('button[type="submit"]')?.textContent === 'Save sample', 'native submit control');
    check(parsed.querySelector('[role="status"]')?.id === 'sample-status', 'announced sample feedback');
    check(parsed.querySelectorAll('script').length === 1 && !parsed.querySelector('script[src],link,iframe,img'), 'self-contained executable HTML');
    check(!parsed.querySelector('[src],[href],[action]'), 'no external resources or submission');
    check(parsed.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content.includes("default-src 'none'"), 'offline content policy');
    const style = parsed.querySelector('style')?.textContent ?? '';
    for (const [key, original] of Object.entries(tokens)) {
      const value = key === '--primary' ? tokens['--action'] ?? original : key === '--primary-foreground' ? tokens['--action-foreground'] ?? original : original;
      check(style.includes(key + ':' + value.replace(/[<>]/g, '')), 'preserved token ' + key);
    }
    return problems;
  }), contracts);
  assert.deepEqual(invalidContracts, [], 'Every light and dark HTML export has safe, labeled, offline structure');
  const malicious = { ...catalogThemes['editorial-dark'], title: 'Title </title><script>alert(1)</script><!--', license: '--><script>alert(2)</script>', modes: { ...catalogThemes['editorial-dark'].modes, light: { ...catalogThemes['editorial-dark'].modes.light, tokens: { ...catalogThemes['editorial-dark'].modes.light.tokens, '--font-sans': 'system-ui;</style><script>alert(3)</script>' } } } };
  assert.deepEqual(await samplePage.evaluate(html => {
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    return { scripts: parsed.querySelectorAll('script').length, styles: parsed.querySelectorAll('style').length, title: parsed.title };
  }, themeHtml(malicious, 'light')), { scripts: 1, styles: 1, title: malicious.title + ' — HTML sample' }, 'Metadata and CSS cannot introduce extra HTML or executable elements');

  for (const [id, theme] of Object.entries(catalogThemes)) {
    await samplePage.goto('about:blank');
    await samplePage.setContent(samples[id][theme.scheme]);
    await samplePage.getByRole('textbox', { name: 'Project name', exact: true }).fill('Offline ' + id);
    await samplePage.getByRole('button', { name: 'Save sample', exact: true }).click();
    assert.equal(await samplePage.getByRole('status').textContent(), 'Sample saved. Changes stay in this preview.', id + ': exported sample works offline');
    const fonts = await samplePage.evaluate(() => ['--font-sans', '--font-display', '--font-mono'].map(name => getComputedStyle(document.documentElement).getPropertyValue(name).trim()));
    assert.ok(fonts.every(Boolean), id + ': font custom properties resolve without external fonts');
  }
  assert.deepEqual(requests, [], 'All exported samples work with zero network requests');
  for (const id of ['editorial-dark', 'linear-quality', 'brutalism']) {
    for (const width of [390, 1440, 1728]) {
      await samplePage.goto('about:blank');
      await samplePage.setViewportSize({ width, height: 1000 });
      await samplePage.setContent(samples[id][themes[id].scheme]);
      assert.ok(await samplePage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id + ': standalone sample reflows at ' + width);
      assert.deepEqual((await new AxeBuilder({ page: samplePage }).analyze()).violations, [], id + ': sample accessibility at ' + width);
    }
  }
  await offline.close();

  if (!previewOnly) {
    await page.setViewportSize({ width: 390, height: 1000 });
    await page.goto(origin + '/?page-theme=eidova-default&mode=light', { waitUntil: 'networkidle' });
    const initial = await page.locator('html').evaluate(node => ({ background: getComputedStyle(node).getPropertyValue('--background'), styles: node.style.cssText }));
    for (const mode of ['light', 'dark']) {
      if (mode === 'dark') await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
      for (const id of ['editorial-dark', 'linear-quality', 'editorial-dark', 'monochrome-industrial', 'brutalism']) {
        const theme = themes[id];
        await search.fill(theme.title);
        const button = page.getByRole('button', { name: 'Apply to site: ' + theme.title, exact: true });
        await button.focus();
        await button.press('Enter');
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
        assert.equal(await button.textContent(), 'Apply');
        await page.waitForURL(url => url.searchParams.get('page-theme') === id);
        assert.equal(await page.locator('html').getAttribute('data-design-system'), id);
        assert.equal(await page.locator('html').getAttribute('data-theme'), mode);
        const palette = theme.modes[mode], expected = { ...palette.tokens, ...palette.siteOverrides };
        assert.deepEqual(await page.locator('html').evaluate((node, names) => Object.fromEntries(names.map(name => [name, node.style.getPropertyValue(name)])), Object.keys(expected)), expected);
        assert.ok(await button.evaluate(node => node === document.activeElement), 'Applying retains keyboard focus');
        assert.match(await page.locator('.theme-picker-trigger').evaluate(node => getComputedStyle(node).fontFamily), /Inter/);
        assert.equal(await page.getByRole('slider', { name: 'Page theme', exact: true }).getAttribute('aria-valuetext'), theme.title);
        assert.match(await page.locator('.site-header .wordmark').evaluate(node => getComputedStyle(node).fontFamily), /Newsreader/);
        for (const width of [390, 1440, 1728]) {
          await page.setViewportSize({ width, height: 1000 });
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id + ': page reflow');
        }
        if (id === 'monochrome-industrial') assert.match(await page.locator('.hero h1').evaluate(node => getComputedStyle(node).fontFamily), /Space Grotesk/);
        assert.deepEqual((await page.evaluate(measureTextContrast)).filter(item => item.ratio < item.minimum), [], id + ' ' + mode + ': representative site contrast');
      }
    }
    await page.goto(origin + '/?page-theme=metal-fx-gold&mode=light', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), 'metal-fx-chromatic', 'Retired theme links select their retained replacement');
    assert.equal(await page.getByRole('slider', { name: 'Page theme', exact: true }).getAttribute('aria-valuetext'), 'Metal Fx Chromatic');
    await search.fill('Linear');
    await page.getByRole('button', { name: 'Apply to site: Linear Quality', exact: true }).click();
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), 'linear-quality');
    await page.goto(origin, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), 'linear-quality', 'Saved theme applies without a URL choice');
    await page.getByRole('button', { name: 'Restore default', exact: true }).click();
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), null);
    assert.equal(await page.locator('html').getAttribute('data-brand'), 'eidova-paper');
    assert.equal(await page.evaluate(() => localStorage.getItem('eidova-page-theme')), null);
    await page.setViewportSize({ width: 390, height: 1000 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
    assert.deepEqual(await page.locator('html').evaluate(node => ({ background: getComputedStyle(node).getPropertyValue('--background'), styles: node.style.cssText })), initial);
    await page.goBack({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), 'linear-quality');
    await page.goForward({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('html').getAttribute('data-page-theme'), null);
    for (const id of ['unknown', '__proto__', 'constructor']) {
      await page.goto(origin + '/?page-theme=' + id, { waitUntil: 'networkidle' });
      assert.equal(await page.locator('html').getAttribute('data-brand'), 'eidova-paper');
    }
    await page.goto(origin + '/?page-theme=linear-quality&mode=dark&q=Linear&appearance=dark', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Apply to site: Linear Quality', exact: true }).click();
    const url = new URL(page.url());
    assert.equal(url.searchParams.get('q'), 'Linear');
    assert.equal(url.searchParams.get('appearance'), 'dark');
    assert.equal(url.searchParams.get('mode'), 'dark');
    await page.evaluate(() => document.documentElement.style.fontSize = '200%');
    await page.setViewportSize({ width: 390, height: 1000 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.goto(origin + '/showcase?page-theme=linear-quality', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('html').getAttribute('data-brand'), 'eidova-catalog');
    const blocked = await browser.newContext({ colorScheme: 'light' });
    await blocked.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } }); });
    const blockedPage = await blocked.newPage();
    await blockedPage.goto(origin + '/?mode=light', { waitUntil: 'networkidle' });
    await blockedPage.getByRole('button', { name: 'Apply to site: Linear Quality', exact: true }).click();
    await blockedPage.reload({ waitUntil: 'networkidle' });
    assert.equal(await blockedPage.locator('html').getAttribute('data-page-theme'), 'linear-quality');
    await blocked.close();
  }
  await context.close();
  if (!previewOnly) {
  const pickerContext = await browser.newContext({ viewport: { width: 390, height: 1000 }, colorScheme: 'light', reducedMotion: 'reduce' });
  const pickerPage = await pickerContext.newPage();
  pickerPage.on('pageerror', error => errors.push(error.message));
  await pickerPage.route('**/api/catalog', route => route.abort());
  await pickerPage.goto(origin + '/?mode=light&q=Linear', { waitUntil: 'networkidle' });
  const picker = pickerPage.locator('.page-theme-picker');
  const slider = pickerPage.getByRole('slider', { name: 'Page theme', exact: true });
  await slider.focus();
  await slider.press('End');
  assert.notEqual(await pickerPage.locator('html').getAttribute('data-page-theme'), null, 'The slider applies the final theme immediately');
  const lastTheme = await pickerPage.locator('html').getAttribute('data-page-theme');
  await slider.press('Home');
  assert.equal(await pickerPage.locator('html').getAttribute('data-page-theme'), null, 'Home restores the default');
  await slider.press('ArrowRight');
  assert.equal(await pickerPage.locator('html').getAttribute('data-page-theme'), 'linear-quality');
  assert.equal(await slider.getAttribute('aria-valuetext'), themes['linear-quality'].title);
  assert.ok(await slider.evaluate(node => node === document.activeElement), 'Theme changes retain slider focus');
  await pickerPage.goBack();
  assert.equal(await slider.inputValue(), '0', 'Back restores the slider position');
  await pickerPage.goForward();
  await pickerPage.reload({ waitUntil: 'networkidle' });
  assert.equal(await pickerPage.locator('html').getAttribute('data-page-theme'), 'linear-quality', 'Slider selection survives reload');
  const sliderRect = await slider.boundingBox();
  await slider.click({ position: { x: sliderRect.width - 2, y: sliderRect.height / 2 } });
  assert.equal(await pickerPage.locator('html').getAttribute('data-page-theme'), lastTheme, 'Pointer input applies the final theme');
  await slider.press('Home');
  const choose = pickerPage.getByRole('button', { name: /Choose page theme:/ });
  await choose.click();
  assert.equal(await pickerPage.locator('.theme-choice:not(.theme-default-choice)').count(), Object.keys(themes).length, 'Picker shows every named theme when the remote catalog is unavailable');
  const pickerSearch = pickerPage.getByRole('searchbox', { name: 'Search page themes', exact: true });
  assert.ok(await pickerSearch.evaluate(node => node === document.activeElement));
  await pickerSearch.fill('nothing-matches');
  await pickerPage.getByText('No matching themes. Try another name.', { exact: true }).waitFor();
  for (const id of ['bmw', 'ferrari', 'lamborghini', 'brutalism']) {
    assert.ok(themes[id], id + ' is in the unified catalog');
    await pickerSearch.fill(themes[id].title);
    await pickerPage.getByRole('button', { name: 'Apply page theme: ' + themes[id].title, exact: true }).click();
    assert.equal(await pickerPage.locator('html').getAttribute('data-page-theme'), id);
    await choose.click();
  }
  await pickerSearch.fill('Linear');
  assert.equal(await pickerPage.locator('.theme-choice:not(.theme-default-choice)').count(), Object.values(themes).filter(theme => (theme.title+' '+theme.category).toLowerCase().includes('linear-quality')).length);
  await pickerSearch.press('ArrowDown');
  assert.ok(await pickerPage.getByRole('button', { name: 'Apply page theme: Linear Quality', exact: true }).evaluate(node => node === document.activeElement));
  await pickerPage.keyboard.press('ArrowDown');
  await pickerPage.keyboard.press('Enter');
  assert.equal(await pickerPage.locator('html').getAttribute('data-page-theme'), 'linear-quality');
  assert.ok(await choose.evaluate(node => node === document.activeElement));
  assert.equal(await pickerPage.locator('#page-theme-menu').count(), 0);
  assert.equal(await pickerPage.evaluate(() => scrollY), 0, 'Selecting from the picker keeps the landing page in view');
  assert.equal(new URL(pickerPage.url()).searchParams.get('q'), 'Linear');
  await choose.click();
  await pickerPage.getByRole('button', { name: 'Previous page theme', exact: true }).click();
  assert.equal(await pickerPage.locator('html').getAttribute('data-page-theme'), 'linear-quality');
  await pickerSearch.press('Escape');
  assert.equal(await choose.getAttribute('aria-expanded'), 'false');
  assert.ok(await choose.evaluate(node => node === document.activeElement));
  await choose.click();
  await pickerPage.locator('.site-header .wordmark').click();
  assert.equal(await choose.getAttribute('aria-expanded'), 'false', 'Outside clicks dismiss the nonmodal picker');
  await choose.click();
  await pickerPage.getByRole('button', { name: 'Eidova default', exact: true }).click();
  await choose.click();
  const visited = new Set();
  for (let index = 0; index < uniquePaletteCount + 1; index++) {
    await pickerPage.getByRole('button', { name: 'Next page theme', exact: true }).click();
    visited.add(await pickerPage.locator('html').getAttribute('data-page-theme'));
  }
  assert.equal(visited.size, uniquePaletteCount + 1, 'Next cycles through every distinct palette and the default');
  assert.equal(await pickerPage.locator('html').getAttribute('data-page-theme'), null);
  await pickerSearch.press('Escape');
  for (const mode of ['light', 'dark']) {
    if (mode === 'dark') await pickerPage.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
    for (const width of [390, 1440, 1728]) {
      await pickerPage.setViewportSize({ width, height: 1000 });
      await choose.click();
      assert.deepEqual((await new AxeBuilder({ page: pickerPage }).include('.page-theme-picker').analyze()).violations, []);
      assert.ok(await pickerPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await pickerSearch.press('Escape');
      await pickerPage.locator('#connect').evaluate(node => node.scrollIntoView({ behavior: 'instant' }));
      const headerBox = await pickerPage.locator('.site-header').boundingBox();
      const pickerBox = await picker.boundingBox();
      assert.ok(pickerBox.y >= headerBox.y && pickerBox.y + pickerBox.height <= headerBox.y + headerBox.height + 1, 'The theme picker belongs inside the sticky navbar');
    }
  }
  await pickerPage.evaluate(() => document.documentElement.style.fontSize = '200%');
  for (const width of [390, 768, 1440]) {
    await pickerPage.setViewportSize({ width, height: 1000 });
    await choose.click();
    assert.ok(await pickerPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'The open picker reflows at 200% text');
    assert.ok(await pickerPage.locator('#page-theme-menu').evaluate(node => node.getBoundingClientRect().bottom <= innerHeight), 'The open picker fits vertically at 200% text');
    await pickerSearch.press('Escape');
  }
  await pickerContext.close();
  }
  assert.deepEqual(errors, []);
  console.log(`All ${Object.keys(themes).length} standalone HTML samples pass both-mode structure and token preservation, native-mode offline interactivity, and focused accessibility. Compact browsing, ${uniquePaletteCount} retained palettes, one adjacent sample, similarity CSV, HTML downloads and original preview/focus checks pass at 390/1440/1728px.${previewOnly ? ' Existing picker/appearance regressions were retained but not repeated.' : ' Representative appearance, persistence, history, storage, picker, catalog outage and text zoom regressions also pass.'}`);
} finally { await browser.close(); }
