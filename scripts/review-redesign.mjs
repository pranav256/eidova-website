import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { browserLaunchOptions } from './verification-config.mjs';
import AxeBuilder from '@axe-core/playwright';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const output = '.work/redesign-1311';
await mkdir(output, { recursive: true });
const browser = await chromium.launch(browserLaunchOptions());
const errors = [], views = [];
const themes = JSON.parse(await readFile('src/catalog-themes.json', 'utf8'));
const families = JSON.parse(await readFile('src/design-families.json', 'utf8'));
const themeEntries = Object.entries(themes);
const paletteOwners = Object.fromEntries(themeEntries.map(([id, theme], index) => [id, themeEntries.slice(0, index).find(([, other]) => JSON.stringify(other.modes) === JSON.stringify(theme.modes))?.[0] ?? id]));
const distinctThemeIds = themeEntries.filter(([id]) => paletteOwners[id] === id).map(([id]) => id);
assert.equal(themeEntries.length, 110, 'Only approved themes are selectable');
const nativeFamilies = families.filter(family => Object.hasOwn(themes, family.representative));
assert.equal(nativeFamilies.length, 3, 'Only approved native specimens are bundled');
const previewFamily = nativeFamilies[0];
const previewId = previewFamily.representative;
const previewName = themes[previewId].title;

async function expectSitePalette(page, id, mode) {
  await page.waitForFunction(({ id, mode }) => document.documentElement.dataset.pageTheme === id && document.documentElement.dataset.theme === mode, { id, mode });
  const expected = { ...themes[id].modes[mode].tokens, ...themes[id].modes[mode].siteOverrides };
  const actual = await page.locator('html').evaluate((node, names) => Object.fromEntries(names.map(name => [name, node.style.getPropertyValue(name)])), Object.keys(expected));
  assert.deepEqual(actual, expected, 'Every site route uses the selected effective palette');
  assert.equal(await page.locator('.page-theme-picker').count(), 1, 'Every site route exposes one shared theme picker');
  assert.ok((await page.locator('.theme-picker-trigger').textContent()).includes(themes[id].title));
}

try {
  for (const width of [390, 1440, 1728]) {
    for (const mode of ['light', 'dark']) for (const route of ['/', '/resources', '/docs', '/showcase']) {
      const surface = route === '/' ? 'home' : route.slice(1);
      const context = await browser.newContext({ viewport: { width, height: 1000 }, colorScheme: 'light', reducedMotion: 'reduce' });
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      const routeUrl = new URL(origin + route); routeUrl.searchParams.set('mode', mode);
      await page.goto(routeUrl.href, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      if (route === '/showcase' && width === 390 && mode === 'light') {
        await page.goto(origin + '/showcase#demo-sites', { waitUntil: 'networkidle' });
        const positions = await page.evaluate(() => {
          const header = document.querySelector('.site-header').getBoundingClientRect();
          const headerBackground = getComputedStyle(document.querySelector('.site-header')).backgroundColor;
          const navigation = document.querySelector('.showcase-chapter-nav').getBoundingClientRect();
          const section = document.querySelector('#demo-sites').getBoundingClientRect();
          return { scrollY, headerBottom: header.bottom, headerBackground, navigationTop: navigation.top, navigationBottom: navigation.bottom, sectionTop: section.top, scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior };
        });
        assert.ok(positions.scrollY > 0, 'Direct showcase links should reach their section');
        assert.ok(positions.navigationTop >= positions.headerBottom, 'The mobile chapter bar should clear the header');
        assert.ok(positions.sectionTop >= positions.navigationBottom, 'A direct section link should clear both sticky bars');
        assert.doesNotMatch(positions.headerBackground, /^rgba\(/, 'Sticky header content should not show through the surface');
        assert.equal(positions.scrollBehavior, 'auto', 'Reduced-motion preference should disable smooth page scrolling');
        await page.goto(routeUrl.href, { waitUntil: 'networkidle' });
      }
      assert.equal(await page.locator('a[href="/studio"]').count(), 0);
      assert.equal(await page.locator('html').getAttribute('data-theme'), mode);
      assert.equal(await page.locator('html').getAttribute('data-design-system'), 'minimal-light');
      assert.equal(await page.locator('html').getAttribute('data-brand'), 'eidova-paper');
      assert.equal(await page.locator('.page-theme-picker').count(), 1, 'All ordinary routes share the same theme picker');
      assert.match(await page.locator('h1').evaluate(node => getComputedStyle(node).fontFamily), /Newsreader/);
      assert.match(await page.locator('body').evaluate(node => getComputedStyle(node).fontFamily), /Inter/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      for (const img of await page.locator('img').all()) { if (await img.isVisible()) { await img.scrollIntoViewIfNeeded(); await img.evaluate(node => node.decode()); } }
      assert.ok(await page.locator('img').evaluateAll(images => images.filter(image => image.checkVisibility()).every(image => image.complete && image.naturalWidth > 0)));
      if (route === '/docs') {
        await page.getByRole('link', { name: 'Review evidence', exact: true }).click();
        await page.getByRole('heading', { name: 'Know what was checked', exact: true }).waitFor();
        assert.match(await page.locator('#review-evidence').textContent(), /partial report/);
        const kit=page.getByText('Kit handoff and icon tools', {exact:true});
        await kit.focus();await page.keyboard.press('Enter');
        assert.equal(await kit.evaluate(node=>node.parentElement.open),true);
        assert.match(await page.locator('#review-evidence details').textContent(),/included at/);
        await page.getByText('Example: default, menu open and keyboard focus',{exact:true}).click();
        assert.ok(await page.getByText('node dist/stdio.js review-browser http://127.0.0.1:5173 --states review-states.json',{exact:true}).isVisible());
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await page.locator('#review-evidence').screenshot({path:`${output}/${width}-${mode}-review-evidence.png`});
      }
      if (route === '/') {
        await page.getByRole('heading', { name: 'Design systems, in real code.', exact: true }).waitFor();
        await page.locator('.theme-list > .theme-row').first().waitFor();
        assert.equal(await page.locator('.theme-list').evaluate(node => node.tagName), 'UL');
        assert.equal(await page.locator('.theme-list > .theme-row').count(), Math.min(12, distinctThemeIds.length));
        const countTops = await page.locator('.hero-stats dd').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));
        assert.ok(countTops.every(top => Math.abs(top - countTops[0]) < 1), 'Toolkit counts should share a top edge');
        assert.equal(await page.locator('.theme-list img').count(), 0);
        assert.equal(await page.locator('.theme-row-swatches').count(), Math.min(12, distinctThemeIds.length), 'The initial catalog uses one consistent compact swatch format');
        assert.ok(await page.locator('.theme-row-swatches').evaluateAll(nodes => nodes.every(node => node.children.length === 4 && node.getAttribute('aria-hidden') === 'true')), 'Swatches are decorative and contain four semantic colors');
        assert.equal(await page.locator('.theme-inspect[aria-label^="View theme: "]').count(), Math.min(12, distinctThemeIds.length));
        assert.equal(await page.locator('.theme-live-footer').getByRole('button', { name: /^Preview & HTML:/ }).count(), 1, 'Only the selected inline preview opens the full preview');
        assert.equal(await page.locator('.theme-row-actions').getByRole('button', { name: /^Apply to site:/ }).count(), Math.min(12, distinctThemeIds.length));
        assert.ok((await page.locator('#themes > .section-heading p').textContent()).includes(distinctThemeIds.length + ' distinct themes'));
        await page.locator('.hero-actions').getByRole('link', { name: 'Connect your agent' }).click();
        await page.getByRole('heading', { name: 'Install Eidova', exact: true }).waitFor();
        assert.equal(new URL(page.url()).hash, '#connect');
        if (width === 390) {
          const menu = page.locator('.mobile-menu');
          await menu.locator('summary').press('Enter');
          assert.equal(await menu.evaluate(node => node.open), true);
          await menu.getByRole('link', { name: 'Resources', exact: true }).click();
          assert.equal(await menu.evaluate(node => node.open), false);
          await page.getByRole('heading', { name: 'Resources', exact: true }).waitFor();
          assert.equal(new URL(page.url()).pathname, '/resources');
          await menu.locator('summary').press('Enter');
          await menu.locator('summary').press('Escape');
          assert.equal(await menu.evaluate(node => node.open), false);
          assert.ok(await menu.locator('summary').evaluate(node => node === document.activeElement));
          await page.goto(routeUrl.href, { waitUntil: 'networkidle' });
        }
      }
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      const violations = (await new AxeBuilder({ page }).exclude('iframe').analyze()).violations;
      views.push({ width, route, mode, violations });
      await page.screenshot({ path: `${output}/${width}-${mode}-${surface}-hero.png` });
      for (const id of route === '/' ? ['connect', 'themes', 'resources'] : route === '/showcase' ? ['components', 'interactions'] : []) {
        await page.locator('#' + id).evaluate(node => node.scrollIntoView({ behavior: 'instant', block: 'start' }));
        if (mode === 'light') await page.screenshot({ path: `${output}/${width}-${surface}-${id}.png` });
      }
      await context.close();
    }
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  for (const route of ['/', '/resources', '/docs', '/showcase']) {
    await page.goto(origin + route, { waitUntil: 'networkidle' });
    for (const width of [320, 600, 768, 1024]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route} overflows at ${width}`);
    }
    await page.evaluate(() => document.documentElement.style.fontSize = '200%');
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route} text zoom overflows at ${width}`);
    }
    await page.evaluate(() => document.documentElement.style.fontSize = '');
  }
  await page.goto(origin, { waitUntil: 'networkidle' });
  const mcpUrl = (process.env.WEBSITE_EXPECTED_MCP_URL || 'https://eidova-mcp.vercel.app/mcp').replace(/\/$/, '');
  assert.equal(await page.locator('.profile-picker').count(), 0, 'Setup exposes one complete connection');
  assert.match(await page.locator('.tool-options').textContent(), /All 41 public tools/);
  for (const name of ['Codex', 'Claude Code', 'Claude Desktop', 'Cursor', 'VS Code', 'Server URL']) {
    await page.getByRole('tab', { name, exact: true }).click();
    const setup = ['Claude Desktop', 'Server URL'].includes(name) ? await page.locator('#mcp-endpoint').inputValue() : await page.locator('.client-panel pre').textContent();
    assert.ok(setup.includes(mcpUrl) && !setup.includes(mcpUrl + '/full'), name + ' includes the complete toolset');
  }
  await page.getByRole('button', { name: 'Show all themes', exact: true }).click();
  await page.waitForFunction(count => document.querySelectorAll('.theme-list > .theme-row').length === count, distinctThemeIds.length);
  const listedPalettes = await page.locator('.theme-inspect').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label').replace(/^View theme: /, '')));
  assert.deepEqual([...listedPalettes].sort(), distinctThemeIds.map(id => themes[id].title).sort(), 'The full default list includes each palette owner exactly once');
  await page.getByRole('button', { name: /Choose page theme:/ }).click();
  const pickerNames = await page.locator('.theme-choice:not(.theme-default-choice)').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')));
  assert.deepEqual(pickerNames.sort(), themeEntries.map(([, theme]) => 'Apply page theme: ' + theme.title).sort(), 'The shared picker retains every approved searchable theme name');
  const sampleId = themeEntries[0][0];
  await page.getByRole('searchbox', { name: 'Search page themes', exact: true }).fill(themes[sampleId].title);
  await page.getByRole('button', { name: 'Apply page theme: ' + themes[sampleId].title, exact: true }).click();
  await expectSitePalette(page, sampleId, 'light');
  await page.getByRole('searchbox', { name: 'Search themes', exact: true }).fill(themes[sampleId].title);
  await page.waitForFunction(title => document.querySelector('.theme-inspect')?.getAttribute('aria-label') === 'View theme: ' + title, themes[sampleId].title);
  const themeSelection = page.locator('.theme-row-title h3').getByRole('button', { name: 'View theme: ' + themes[sampleId].title, exact: true });
  await themeSelection.click();
  await page.waitForFunction(title => document.querySelector('#live-preview-title')?.textContent === title, themes[sampleId].title);
  assert.equal(await themeSelection.getAttribute('aria-pressed'), 'true');
  assert.ok(await page.locator('.theme-live-footer').getByRole('button', { name: 'Preview & HTML: ' + themes[sampleId].title, exact: true }).isVisible(), 'Searching and selecting a theme exposes its inline preview');
  assert.equal(await page.getByRole('button', { name: 'Apply to site: ' + themes[sampleId].title, exact: true }).getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Restore default', exact: true }).click();
  await page.goto(origin + '/?preview=' + previewId, { waitUntil: 'networkidle' });
  const preview = page.getByRole('dialog', { name: previewName + ' preview', exact: true });
  await preview.waitFor();
  assert.equal(await preview.getByRole('button', { name: 'HTML sample', exact: true }).getAttribute('aria-pressed'), 'true');
  assert.equal(await preview.locator('iframe.theme-runtime-preview').getAttribute('sandbox'), 'allow-scripts allow-forms');
  const htmlSample = page.frameLocator('iframe[title="' + previewName + ' HTML sample"]');
  await htmlSample.getByRole('textbox', { name: 'Project name', exact: true }).fill('Preview workspace');
  await htmlSample.getByRole('button', { name: 'Save sample', exact: true }).click();
  await htmlSample.getByRole('status').filter({ hasText: 'Sample saved. Changes stay in this preview.' }).waitFor();
  await preview.getByRole('button', { name: 'HTML source', exact: true }).click();
  const htmlSource = preview.locator('pre[aria-label="' + previewName + ' HTML source"]');
  assert.match(await htmlSource.textContent(), /<!doctype html>/i);
  assert.ok((await htmlSource.textContent()).includes('Theme tokens: ' + previewName));
  assert.equal(await preview.locator('iframe.theme-runtime-preview').count(), 0, 'HTML source replaces the runtime sample');
  assert.ok(await preview.getByRole('button', { name: 'Copy HTML', exact: true }).isVisible());
  const downloadStarted = page.waitForEvent('download');
  await preview.getByRole('button', { name: 'Download HTML', exact: true }).click();
  const download = await downloadStarted;
  assert.equal(download.suggestedFilename(), previewId + '.html');
  assert.ok((await readFile(await download.path(), 'utf8')).includes('Theme tokens: ' + previewName));
  await preview.getByRole('button', { name: 'Original components', exact: true }).click();
  assert.equal(await preview.locator('iframe.specimen-frame').getAttribute('title'), previewFamily.title + ' component preview');
  assert.equal(new URL(await preview.locator('iframe.specimen-frame').getAttribute('src'), origin).searchParams.get('specimen'), previewFamily.representative);
  await preview.getByRole('button', { name: 'HTML sample', exact: true }).click();
  await htmlSample.getByRole('textbox', { name: 'Project name', exact: true }).press('Escape');
  await preview.waitFor({ state: 'hidden' });
  assert.ok(await page.getByRole('searchbox', { name: 'Search themes', exact: true }).evaluate(node => document.activeElement === node), 'Closing a directly linked sample restores focus to search');
  await page.getByRole('searchbox', { name: 'Search themes', exact: true }).fill(previewName);
  await page.getByRole('button', { name: 'View theme: ' + previewName, exact: true }).click();
  const previewTrigger = page.locator('.theme-live-footer').getByRole('button', { name: 'Preview & HTML: ' + previewName, exact: true });
  await previewTrigger.click();
  await preview.getByRole('button', { name: 'Close preview', exact: true }).click();
  await preview.waitFor({ state: 'hidden' });
  assert.ok(await previewTrigger.evaluate(node => document.activeElement === node), 'Closing a catalog preview restores focus to its inline preview action');
  await page.goto(origin + '/?theme=linear', { waitUntil: 'networkidle' });
  assert.equal(await page.locator('dialog[open]').count(), 0, 'Retired preview parameters are ignored');
  assert.equal(new URL(page.url()).searchParams.has('preview'), false);
  await page.goto(origin + '/docs?mode=light', { waitUntil: 'networkidle' });
  assert.equal(await page.locator('#quick-start .docs-command code').textContent(), 'codex mcp add eidova --url ' + mcpUrl, 'Docs use the complete connection');
  for (const route of ['/', '/resources', '/docs', '/showcase']) for (const mode of ['light', 'dark']) {
    await page.goto(origin + route + '?page-theme=bmw&mode=' + mode, { waitUntil: 'networkidle' });
    await expectSitePalette(page, 'bmw', mode);
    if (route === '/') {
      const installPalette = await page.locator('.config-panel').evaluate(node => ({ panel: getComputedStyle(node).getPropertyValue('--primary').trim(), root: getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() }));
      assert.equal(installPalette.panel, installPalette.root, 'Installation controls share the selected site palette');
    }
  }
  await page.locator('.desktop-navigation').getByRole('link', { name: 'Docs', exact: true }).click();
  await expectSitePalette(page, 'bmw', 'dark');
  assert.equal(new URL(page.url()).searchParams.get('page-theme'), 'bmw', 'Header navigation carries the selected palette');
  await page.getByRole('navigation', { name: 'Footer navigation', exact: true }).getByRole('link', { name: 'Showcase', exact: true }).click();
  await expectSitePalette(page, 'bmw', 'dark');
  await page.goto(origin + '/?page-theme=eidova-default&mode=light', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await page.goto(origin + '/showcase?mode=light', { waitUntil: 'networkidle' });
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  await context.close();
  const systemContext = await browser.newContext({ colorScheme: 'dark' });
  const systemPage = await systemContext.newPage();
  await systemPage.goto(origin, { waitUntil: 'networkidle' });
  assert.equal(await systemPage.locator('html').getAttribute('data-theme'), 'dark');
  await systemPage.emulateMedia({ colorScheme: 'light' });
  await systemPage.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  await systemContext.close();
  await writeFile(`${output}/accessibility.json`, JSON.stringify({ origin, views, errors, defaults: 'pass', reflow: 'pass', textZoom: 'pass', savedAndUrlAppearance: 'pass', catalog: { distinctPalettes: distinctThemeIds.length, searchableNames: themeEntries.length }, nativeHtmlPreview: 'pass', siteWideAppearance: 'pass', excluded: 'Original embedded component specimens; their themes are reviewed separately.' }, null, 2));
  console.log(JSON.stringify({ views: views.length, violations: views.flatMap(view => view.violations.map(rule => ({ route: view.route, width: view.width, id: rule.id, impact: rule.impact, nodes: rule.nodes.map(node => node.target) }))), errors }));
  assert.deepEqual(errors, []);
  assert.ok(views.every(view => view.violations.length === 0));
} finally { await browser.close(); }
