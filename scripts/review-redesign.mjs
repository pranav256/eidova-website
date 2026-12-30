import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { browserLaunchOptions } from './verification-config.mjs';
import { prepareLazyImages, assertImagesDecoded } from './overhaul-image-readiness.mjs';
import { requireNextProduction } from './overhaul-public-contracts.mjs';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const output = process.env.REDESIGN_EVIDENCE_DIR || '.work/redesign';
const endpoint = (process.env.WEBSITE_EXPECTED_MCP_URL || 'https://eidova.129.225.71.234.sslip.io/mcp').replace(/\/$/, '');
const { buildId } = await requireNextProduction({ origin });
const { entries } = JSON.parse(await readFile('public/theme-assets/index.json', 'utf8'));
const { tools } = JSON.parse(await readFile('src/showcase-data.json', 'utf8'));
const selected = entries.find(entry => entry.id === 'recent-sueneo0');
const detail = '/themes/' + selected.id;
const source = detail + '/source';
const headings = {
  '/': 'Build websites worth looking at.',
  '/themes': 'Find a theme for your website.',
  [detail]: selected.title,
  [source]: selected.title + ' source files',
  '/playground': 'Compare in context.',
  '/resources': 'Resources',
  '/docs': 'The manual.',
  '/setup': 'Connect your agent.',
};
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const link = (scope, name) => scope.getByRole('link', { name, exact: true });
const frame = page => page.locator('.site-theme-frame');
const viewport = width => ({ width, height: 1000 });
const views = [], errors = [], reflow = [];
await mkdir(output, { recursive: true });
const browser = await chromium.launch(browserLaunchOptions());

async function newPage(options = {}) {
  const context = await browser.newContext({ baseURL: origin, viewport: viewport(1440), reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push({ url: page.url(), message: error.message }));
  page.setDefaultTimeout(10000);
  return page;
}

async function checkRoute(page, route) {
  await expect(page.getByRole('heading', { level: 1, name: headings[route], exact: true })).toBeVisible();
  assert.equal(new URL(page.url()).pathname, route);
  await expect(page.locator('a[href*="/showcase"], a[href="/studio"], button button')).toHaveCount(0);
}

async function checkTheme(page, mode, id = 'eidova-default') {
  await expect(frame(page)).toHaveAttribute('data-site-theme', id);
  await expect(frame(page)).toHaveAttribute('data-theme-readiness', 'ready');
  await expect(frame(page)).toHaveAttribute('data-appearance', mode);
  if (mode !== 'system') await expect(frame(page)).toHaveCSS('color-scheme', mode);
}

async function checkFonts(page, body = 'Geist', heading = body) {
  const fonts = await frame(page).evaluate(async node => {
    await document.fonts.ready;
    const family = element => getComputedStyle(element).fontFamily.split(',')[0].replace(/["']/g, '');
    const faces = [...document.fonts].filter(face => face.status === 'loaded').map(face => face.family);
    const requests = performance.getEntriesByType('resource').filter(entry => entry.responseStatus === 200 && entry.name.includes('.woff2'));
    return { body: family(node), heading: family(node.querySelector('h1')), faces, urls: requests.map(entry => entry.name) };
  });
  assert.equal(fonts.body, body);
  assert.equal(fonts.heading, heading);
  assert.ok(fonts.faces.includes(body) && fonts.urls.some(url => url.includes(`/${body.toLowerCase()}-latin-`)), `Missing loaded ${body} font: ${page.url()}`);
}

async function measure(page, route, mode, width, zoom = 100) {
  await page.setViewportSize(viewport(width));
  const metrics = await page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return { viewport: innerWidth, content: document.documentElement.scrollWidth, root: getComputedStyle(document.documentElement).fontSize };
  });
  assert.equal(metrics.viewport, width);
  if (zoom === 200) assert.equal(metrics.root, '32px');
  reflow.push({ route, mode, width, zoom, ...metrics });
}

async function reviewViews() {
  for (const width of [390, 768, 1440, 1728]) for (const mode of ['light', 'dark']) {
    const page = await newPage({ viewport: viewport(width), colorScheme: mode === 'dark' ? 'light' : 'dark' });
    for (const route of Object.keys(headings)) {
      const response = await page.goto(`${route}?theme=eidova-default&mode=${mode}`);
      assert.equal(response.status(), 200, route);
      await checkRoute(page, route);
      await checkTheme(page, mode);
      await checkFonts(page);
      await prepareLazyImages(page);
      await assertImagesDecoded(page);
      await measure(page, route, mode, width);
      const { violations, incomplete } = await new AxeBuilder({ page }).exclude('iframe').analyze();
      views.push({ route, width, mode, violations, incomplete });
      const name = route === '/' ? 'home' : route.slice(1).replaceAll('/', '-');
      await page.screenshot({ path: `${output}/${width}-${mode}-${name}.png` });
      if (width === 1440 && mode === 'light') {
        for (const w of [320, 600, 768, 1024]) await measure(page, route, mode, w);
        await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
        for (const w of [390, 768, 1440]) await measure(page, route, mode, w, 200);
        await page.setViewportSize(viewport(width));
      }
    }
    await page.context().close();
  }
}

async function checkSetup(page) {
  const clients = page.getByRole('group', { name: 'Client', exact: true });
  await expect(button(clients, 'Claude Code')).toBeEnabled();
  for (const name of ['Claude Code', 'Codex', 'OpenCode', 'Cursor', 'VS Code', 'Server URL']) {
    const client = button(clients, name);
    if (name === 'Claude Code') await client.press('Enter');
    else await client.click();
    await expect(client).toHaveAttribute('aria-pressed', 'true');
    const setup = page.getByLabel(name + ' setup', { exact: true });
    await expect(setup).toContainText(endpoint);
    await expect(page.getByRole('button', { name: new RegExp('^Copy ' + name, 'i') })).toBeVisible();
    if (name === 'OpenCode') assert.equal(JSON.parse(await setup.textContent()).mcp.servers.eidova.url, endpoint);
  }
  await button(page, 'Copy server URL').press('Enter');
  await expect(page.getByText('Copied to clipboard.', { exact: true })).toBeVisible();
  assert.equal(await page.evaluate(() => window.copiedClientSetup), endpoint);
}

async function checkDocs(page) {
  for (const name of ['1. Connect Eidova', '2. Plan the website', '3. Build and review', 'A complete visual direction']) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  const prompt = page.getByLabel('Starter prompt', { exact: true });
  for (const text of ['choose a suitable theme', 'get-website-blueprint', 'research-web-reference']) await expect(prompt).toContainText(text);
  const directory = page.locator('#tool-directory > details');
  const list = directory.locator('.docs-tool-list > li');
  await expect(directory).toHaveJSProperty('open', false);
  await directory.locator(':scope > summary').press('Space');
  await expect(directory).toHaveJSProperty('open', true);
  await expect(list).toHaveCount(tools.length);
  const search = directory.getByRole('searchbox', { name: 'Search tools' });
  await search.fill('inspect-spacing');
  await search.press('Enter');
  await expect(list).toHaveCount(1);
  await page.getByLabel('Parameters for inspect-spacing', { exact: true }).click();
  await expect(list.locator('details')).toHaveJSProperty('open', true);
  await search.clear();
  await directory.getByRole('combobox', { name: 'Tool category' }).selectOption('Icons');
  await button(directory, 'Search tools').click();
  await expect(list.locator('h3')).toHaveText(tools.filter(tool => tool.category === 'Icons').map(tool => tool.name));
}

async function checkPlayground(page) {
  const search = page.getByRole('searchbox', { name: 'Search themes' });
  await search.fill(selected.id);
  await search.press('Enter');
  await page.getByRole('link', { name: new RegExp('^' + selected.title) }).press('Enter');
  const preview = page.getByRole('region', { name: selected.title + ' website preview' });
  const iframe = preview.locator('iframe');
  await expect(iframe).toHaveAttribute('src', selected.previewUrl);
  await expect(iframe).toHaveAttribute('sandbox', 'allow-scripts allow-forms allow-downloads');
  await iframe.scrollIntoViewIfNeeded();
  const site = iframe.contentFrame();
  await expect(site.getByRole('heading', { name: 'One Wingbeat' })).toBeVisible();
  assert.equal(await site.locator('body').evaluate(() => window.origin), 'null');
  const slider = site.getByRole('slider', { name: 'Flight frame' });
  await expect(slider).toHaveAttribute('aria-valuenow', '3');
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '4');
  await expect(site.getByRole('heading', { name: 'Wings out' })).toBeVisible();
  await button(site, 'Previous frame').click();
  await expect(slider).toHaveAttribute('aria-valuenow', '3');
  await button(preview, 'Mobile').click();
  await expect(button(preview, 'Mobile')).toHaveAttribute('aria-pressed', 'true');
  assert.ok((await iframe.boundingBox()).width <= 390);
  await button(preview, 'Desktop').click();
  await expect(button(preview, 'Desktop')).toHaveAttribute('aria-pressed', 'true');
  assert.ok((await iframe.boundingBox()).width > 390);
  await expect(page.getByRole('button', { name: /Copy HTML|Download HTML|^HTML$/ })).toHaveCount(0);
  await button(page, 'Apply to website').press('Enter');
  await checkTheme(page, 'light', selected.id);
  await checkFonts(page, 'Inter', 'Georgia');
  await page.locator('.design-menu summary').click();
  await page.getByRole('combobox', { name: 'Appearance' }).selectOption('dark');
  await checkTheme(page, 'dark', selected.id);
  await page.locator('.design-menu summary').press('Escape');
  await link(page.getByRole('navigation', { name: 'Main navigation' }), 'Docs').click();
  await checkRoute(page, '/docs');
  await checkTheme(page, 'dark', selected.id);
  await expect(page.getByLabel('Starter prompt', { exact: true })).toContainText(selected.id);
  await page.locator('.design-menu summary').click();
  await button(page, 'Reset website design').click();
  await checkTheme(page, 'dark');
}

async function checkResources(page) {
  const list = page.locator('.resource-list > li');
  await expect(list).toHaveCount(16);
  const read = button(list.filter({ has: page.getByRole('heading', { name: 'Plugin preview index' }) }), 'Read files');
  const dialog = page.getByRole('dialog', { name: 'Plugin preview index files' });
  // Fail only the first manifest request, not the lazy reader chunk or the live retry.
  await page.route('/api/resources/catalogs/plugin-previews', route => route.abort(), { times: 1 });
  await read.press('Enter');
  await expect(dialog.getByRole('alert')).toContainText('Resource files could not load.');
  await button(dialog, 'Retry loading files').click();
  await expect(dialog.getByLabel('Contents of manifest.json')).toContainText('"previews"');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(read).toBeFocused();
}

async function checkHomeEditions() {
  const page = await newPage();
  try {
    await page.goto('/?theme=eidova-default&mode=dark');
    await checkTheme(page, 'dark');
    const gallery = page.locator('.home-designs');
    await expect(gallery.locator('article')).toHaveCount(3);
    for (const id of ['ferrari', 'kami', 'pacman']) {
      const edition = entries.find(entry => entry.id === id);
      await expect(link(gallery, 'Explore ' + edition.title)).toHaveAttribute('href', new RegExp('/themes/' + id));
      const apply = button(gallery, 'Apply ' + edition.title);
      await apply.focus();
      await expect(apply).toBeFocused();
      await apply.press('Enter');
      await checkTheme(page, 'dark', id);
      await page.goBack();
      await checkTheme(page, 'dark');
      await page.goForward();
      await checkTheme(page, 'dark', id);
      await page.locator('.design-menu summary').click();
      await button(page, 'Reset website design').press('Enter');
      await checkTheme(page, 'dark');
      await expect(gallery).toBeVisible();
      if (await page.locator('.design-menu').evaluate(node => node.open)) await page.locator('.design-menu summary').press('Escape');
    }
  } finally { await page.context().close(); }
}

async function checkInteractions() {
  const page = await newPage({ colorScheme: 'dark', reducedMotion: 'no-preference', viewport: { width: 1246, height: 694 } });
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: {
    writeText: async text => { window.copiedClientSetup = text; },
  } }));
  await page.goto('/?mode=system');
  await checkTheme(page, 'system');
  await expect(frame(page)).toHaveCSS('color-scheme', 'dark');
  const study = page.getByRole('figure', { name: 'Geometric studies' });
  await expect(study).toBeVisible();
  assert.equal(await study.evaluate(node => node.getAnimations({ subtree: true }).length), 0);
  await prepareLazyImages(page);
  await assertImagesDecoded(page);
  await page.screenshot({ path: output + '/1246-dark-landing.png' });
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await expect(frame(page)).toHaveCSS('color-scheme', 'light');
  await button(study, 'Next study').press('Enter');
  await expect(study).toContainText('Fold');
  await button(study, 'Previous study').click();
  await expect(study).toContainText('Orbit');
  await expect(page.locator('#collection .lustre-edition').getByRole('link', { name: /^Explore / })).toHaveCount(5);
  await expect(page.locator('.home-library-strip dd')).toHaveText([String(entries.length), '61', '1,174']);
  await page.setViewportSize(viewport(390));
  const menu = page.locator('.mobile-menu');
  const summary = menu.locator('summary');
  await summary.press('Enter');
  await expect(menu).toHaveJSProperty('open', true);
  await link(menu, 'Themes').press('Escape');
  await expect(menu).toHaveJSProperty('open', false);
  await expect(summary).toBeFocused();
  await summary.click();
  await expect(menu).toHaveJSProperty('open', true);
  const settings = page.locator('.design-menu');
  await settings.locator('summary').click();
  await expect(menu).toHaveJSProperty('open', false);
  await expect(settings).toHaveJSProperty('open', true);
  await page.mouse.click(5, 500);
  await expect(settings).toHaveJSProperty('open', false);
  await summary.click();
  const connect = link(page.locator('main'), 'The complete setup guide');
  await connect.focus();
  await expect(connect).toBeFocused();
  await expect(menu).toHaveJSProperty('open', false);
  await connect.click();
  await checkRoute(page, '/setup');
  await page.setViewportSize(viewport(1440));
  await checkSetup(page);
  await link(page.getByRole('banner'), 'Connect agent').click();
  await checkRoute(page, '/setup');
  await checkSetup(page);
  await link(page, 'Continue with the website workflow').click();
  await checkRoute(page, '/docs');
  await checkSetup(page);
  await checkDocs(page);
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await link(page.getByRole('contentinfo'), 'Resources').click();
  await checkRoute(page, '/resources');
  await checkResources(page);
  await page.goto('/?theme=eidova-default&mode=light');
  await link(page, 'Explore the full collection').click();
  await checkRoute(page, '/themes');
  await checkTheme(page, 'light');
  await link(page, 'Next page').click();
  await expect(page).toHaveURL(url => url.pathname === '/themes' && url.searchParams.get('page') === '2');
  await checkTheme(page, 'light');
  await link(nav, 'Playground').click();
  await checkRoute(page, '/playground');
  await checkTheme(page, 'light');
  await checkPlayground(page);
  await page.context().close();
}

async function checkNoScript() {
  const page = await newPage({ javaScriptEnabled: false });
  for (const route of ['/', '/docs', '/setup', '/resources', '/playground']) {
    await page.goto(route);
    await checkRoute(page, route);
    if (route === '/resources') await expect(link(page, 'Show more resources')).toBeVisible();
    else if (route === '/playground') await link(page, 'Open the complete theme catalog').press('Enter');
    else {
      await expect(page.getByLabel('Codex setup')).toContainText(endpoint);
      await expect(button(page, 'Claude Code')).toBeDisabled();
      await expect(button(page, 'Copy Codex command')).toBeDisabled();
      await expect(link(page, 'downloadable client configurations')).toHaveAttribute('href', '/llms.txt');
    }
  }
  await checkRoute(page, '/themes');
  await expect(link(page, 'Next page')).toBeVisible();
  const search = page.getByRole('searchbox', { name: 'Search themes' });
  await search.fill(selected.id);
  await search.press('Enter');
  await link(page, selected.title).press('Enter');
  await checkRoute(page, detail);
  await expect(link(page, 'Open website preview')).toHaveAttribute('href', selected.previewUrl);
  await expect(link(page, 'Versioned source manifest')).toHaveAttribute('href', selected.manifestUrl);
  await link(page, 'Inspect source files').click();
  await checkRoute(page, source);
  await expect(link(page, 'Download complete source')).toHaveAttribute('href', selected.downloadUrl);
  await expect(link(page, 'Download index.html')).toHaveAttribute('href', selected.previewUrl);
  await page.context().close();
}

try {
  await checkHomeEditions();
  await checkInteractions();
  await checkNoScript();
  await reviewViews();
} catch (error) {
  errors.push({ message: error.message });
  throw error;
} finally {
  await browser.close();
  await writeFile(output + '/accessibility.json', JSON.stringify({ origin, buildId, views, reflow, errors }, null, 2));
}
const violations = views.flatMap(({ route, width, mode, violations }) => violations.map(rule => ({ route, width, mode, id: rule.id, targets: rule.nodes.map(node => node.target) })));
const overflow = reflow.filter(test => test.content > test.viewport);
console.log(JSON.stringify({ buildId, views: views.length, measurements: reflow.length, overflow, violations, errors }));
assert.ok(!overflow.length && !violations.length && !errors.length, `See ${output}/accessibility.json`);
