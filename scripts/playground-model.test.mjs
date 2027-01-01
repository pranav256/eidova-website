import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const assetReads = [];
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === './design-catalog' || specifier === './theme-fonts') return nextResolve(specifier + '.ts', context);
    if (specifier.endsWith('?raw')) {
      const resolved = nextResolve(specifier.slice(0, -4), context);
      return { ...resolved, url: resolved.url + '?raw' };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith('?raw')) return { format: 'module', shortCircuit: true, source: 'export default ' + JSON.stringify(readFileSync(new URL(url), 'utf8')) };
    return nextLoad(url, context);
  },
});

globalThis.fetch = async source => {
  const url = new URL(String(source));
  assert.equal(url.protocol, 'file:');
  assetReads.push(url.pathname);
  return new Response(readFileSync(fileURLToPath(url)));
};

const palettes = JSON.parse(readFileSync(new URL('../src/catalog-themes.json', import.meta.url), 'utf8'));
function previewTokens(id, mode) {
  const { tokens, siteOverrides } = palettes[id].modes[mode];
  return { ...tokens, ...siteOverrides };
}
const { playgroundModules, renderPlaygroundHtml } = await import('../src/playground-model.ts');
const { loadThemeFonts } = await import('../src/theme-fonts.ts');
const { sitePalettes } = await import('../src/design-catalog.ts');

test('the default preview uses the site identity without changing catalog palettes', () => {
  for (const mode of ['light', 'dark']) {
    const html = renderPlaygroundHtml({ mode, themeName: 'Artulo default' });
    for (const token of ['--background', '--primary', '--font-sans', '--radius']) assert.ok(html.includes(token + ':' + sitePalettes[mode].tokens[token] + ';'));
    assert.doesNotMatch(html, /--radius:12px/);
  }
  assert.notEqual(sitePalettes.light.tokens['--primary'], palettes['mistral-ai'].modes.light.tokens['--primary']);
});

test('theme typography stays intact in both preview modes', async () => {
  for (const id of ['mistral-ai', 'arc', 'brutalism']) for (const mode of ['light', 'dark']) {
    const tokens = previewTokens(id, mode);
    const fonts = await loadThemeFonts(tokens);
    const html = renderPlaygroundHtml({ mode, themeName: id, tokens, fonts });
    for (const property of ['--font-sans', '--font-display', '--font-mono']) {
      assert.ok(html.includes(`${property}:${tokens[property].replace(/[<>{};]/g, '')};`), `${id}/${mode} keeps ${property}`);
    }
  }
  assert.notEqual(palettes.arc.modes.light.tokens['--font-sans'], palettes.arc.modes.light.tokens['--font-display']);
});

test('Newsreader preview faces retain their normal and italic font files', async () => {
  const fonts = await loadThemeFonts({ '--font-display': 'Newsreader Variable' });
  for (const style of ['normal', 'italic']) {
    const bytes = readFileSync(new URL(`../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-${style}.woff2`, import.meta.url));
    assert.ok(fonts.css.includes(`font-family:'Newsreader Variable';font-style:${style};font-weight:200 800;font-display:swap;src:url('data:font/woff2;base64,${bytes.toString('base64')}')`), style + ' face keeps its matching font bytes');
  }
});

test('the isolated preview bundles only font files used by its theme', async () => {
  const { loadThemeFonts: loadIsolatedFonts } = await import('../src/theme-fonts.ts?isolated-preview');
  const before = assetReads.length;
  const vaporwaveTokens = previewTokens('template-html-ppt-vaporwave', 'light');
  const vaporwaveFonts = await loadIsolatedFonts(vaporwaveTokens);
  assert.equal(vaporwaveFonts.key, 'Inter|Space Grotesk');
  assert.deepEqual(await loadIsolatedFonts(vaporwaveTokens), vaporwaveFonts);
  assert.deepEqual(assetReads.slice(before).map(path => path.split('/').at(-1)).sort(), [
    'inter-latin-400-normal.woff2', 'inter-latin-500-normal.woff2', 'inter-latin-600-normal.woff2',
    'space-grotesk-latin-400-normal.woff2', 'space-grotesk-latin-500-normal.woff2',
  ]);
  assert.ok(vaporwaveFonts.css.includes('SIL OPEN FONT LICENSE'));
  const html = renderPlaygroundHtml({ mode: 'light', themeName: 'Vaporwave', tokens: vaporwaveTokens, fonts: vaporwaveFonts });
  assert.equal((html.match(/@font-face/g) ?? []).length, 5);
  assert.match(html, /src:url\('data:font\/woff2;base64,/);
  assert.doesNotMatch(html, /src:url\(['"]?\/(?:node_modules|assets)\//);
  const geistFonts = await loadThemeFonts(previewTokens('glassmorphic-dark', 'light'));
  assert.equal(geistFonts.key, 'Geist|JetBrains Mono Variable');
  const mono = readFileSync(new URL('../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2', import.meta.url));
  assert.ok(geistFonts.css.includes(`font-family:'JetBrains Mono Variable';font-style:normal;font-weight:100 800;font-display:swap;src:url('data:font/woff2;base64,${mono.toString('base64')}')`));
});

test('all modules keep native interactions, escaping and selected semantic surfaces', async () => {
  const kinds = ['buttons', 'card', 'form', 'table', 'tabs', 'accordion', 'dialog', 'metrics'];
  assert.deepEqual(playgroundModules.map(module => module.kind), kinds);
  const fontTokens = previewTokens('mistral-ai', 'dark');
  const tokens = { '--background': '#102030', '--foreground': '#f4f5f6', '--primary': '</style><script>alert(1)</script>' };
  const fonts = await loadThemeFonts(fontTokens);
  const html = renderPlaygroundHtml({ mode: 'dark', themeName: '</footer><script>alert(1)</script>', tokens, fonts });
  const sections = [...html.matchAll(/<section class="block block-([\w-]+)"[^>]*>[\s\S]*?<\/section>/g)];
  assert.deepEqual(sections.map(([, kind]) => kind), kinds);
  for (const [section, kind] of sections) {
    const title = `block-${kind}-title`;
    assert.ok(section.split('>', 1)[0].includes(`aria-labelledby="${title}"`), kind);
    assert.ok(section.includes(`id="${title}"`), kind);
  }
  assert.ok(html.includes('&lt;/footer&gt;&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('--card:#102030;'));
  assert.ok(html.includes('--popover:#102030;'));
  assert.ok(html.includes('--input:#102030;'));
  assert.ok(html.includes('--card-foreground:#f4f5f6;'));
  assert.ok(html.includes('<dialog'));
  assert.ok(html.includes('<details'));
  assert.ok(html.includes('role="tablist"'));
  assert.ok(html.includes('type="email" required'));
  assert.ok(html.includes('form.reportValidity()'));
  assert.ok(html.includes('.showModal()'));
  assert.ok(html.includes('dialog::backdrop{background:#000}'));
  assert.ok(html.includes("event.key==='ArrowRight'"));
  assert.ok(html.includes("event.key==='Home'"));
  assert.ok(html.includes('prefers-reduced-motion:no-preference'));
  assert.equal((html.match(/<script>/g) ?? []).length, 1);
  assert.equal((html.match(/<\/style>/g) ?? []).length, 1);
  assert.ok(html.includes("default-src 'none'"));
  assert.ok(html.includes("font-src data:; form-action 'none'; base-uri 'none'"));
  assert.doesNotMatch(html, /data-module-id|module-edit|data-edit|eidova-select-module|eidova-highlight-module|exported page|draft/i);
});

test('the isolated preview reports height and native dialog visibility without editor messaging', async () => {
  const fonts = await loadThemeFonts(palettes['mistral-ai'].modes.light.tokens);
  const html = renderPlaygroundHtml({ mode: 'light', themeName: 'My theme', fonts });
  const messages = [...html.matchAll(/postMessage\(\{type:'([^']+)'/g)].map(match => match[1]);
  assert.deepEqual(messages.sort(), ['eidova-preview-dialog-close', 'eidova-preview-dialog-open', 'eidova-preview-height']);
  assert.ok(html.includes('document.body.getBoundingClientRect().height'));
  assert.ok(html.includes('new ResizeObserver(reportHeight).observe(document.body)'));
  assert.ok(html.includes('document.fonts.ready.then(reportHeight)'));
  assert.ok(html.includes("dialog.addEventListener('close'"));
  assert.equal((html.match(/postMessage/g) ?? []).length, 3);
  assert.doesNotMatch(html, /addEventListener\('message'/);
});

test('offline rendered playground typography and keyboard interactions', { skip: process.env.EIDOVA_OFFLINE_PLAYGROUND_REVIEW !== '1', timeout: 90000 }, async () => {
  assert.ok(process.env.EIDOVA_SPACING_CAPTURE, 'Supply the Artulo inspect-spacing capture script.');
  const [{ browserLaunchOptions }, { sitePalettes }, fs, { createHash }, { default: net }] = await Promise.all([
    import('./verification-config.mjs'), import('../src/design-catalog.ts'), import('node:fs/promises'), import('node:crypto'), import('node:net'),
  ]);
  const captureScript = await fs.readFile(process.env.EIDOVA_SPACING_CAPTURE, 'utf8');
  const candidates = 'const candidates = Array.from(document.querySelectorAll("body *"));';
  assert.ok(captureScript.includes(candidates), 'The supplied capture script must expose its DOM candidate selection.');
  const output = new URL('../.work/playground-offline/', import.meta.url);
  await fs.mkdir(output, { recursive: true });
  const hash = bytes => createHash('sha256').update(bytes).digest('hex');
  const report = { status: 'running', scope: 'Offline product renderer and font loader; outer React selector, history, HTTP and full catalog are unverified.', startedAt: new Date().toISOString(), sources: {}, views: [], errors: [], networkRequests: [], listenAttempts: 0 };
  for (const file of ['src/playground-model.ts', 'src/theme-fonts.ts', 'src/catalog-themes.json']) report.sources[file] = hash(await fs.readFile(new URL('../' + file, import.meta.url)));
  report.captureScriptSha256 = hash(captureScript);
  const states = [];
  const originalListen = net.Server.prototype.listen;
  net.Server.prototype.listen = function () { report.listenAttempts++; throw new Error('Offline playground review cannot start a listener.'); };
  let browser;
  async function capture(page, name, modal) {
    const selector = modal ? 'dialog[open], dialog[open] *' : 'body *';
    const scoped = captureScript.replace(candidates, `const candidates = Array.from(document.querySelectorAll(${JSON.stringify(selector)})).filter(element => { const closed = element.closest('details:not([open])'); return !closed || element === closed || closed.querySelector(':scope > summary')?.contains(element); });`);
    const state = await page.evaluate(scoped);
    state.name = name;
    assert.ok(state.elements.some(element => element.tag === (modal ? 'dialog' : 'main')), name + ': capture the rendered surface.');
    assert.equal(state.captureCoverage.truncated, false);
    states.push(state);
    await page.screenshot({ path: fileURLToPath(new URL(`${name}-${state.viewport.width}.png`, output)), fullPage: !modal });
  }
  try {
    const { chromium, expect } = await import('@playwright/test');
    browser = await chromium.launch(browserLaunchOptions());
    report.browser = browser.version();
    for (const width of [390, 1440, 1728]) for (const mode of ['light', 'dark']) for (const fixture of ['default', 'newsreader']) {
      const context = await browser.newContext({ viewport: { width, height: 1000 }, colorScheme: mode, reducedMotion: 'reduce', offline: true, serviceWorkers: 'block' });
      try {
        await context.route('**/*', route => { report.networkRequests.push(route.request().url()); return route.abort(); });
        const page = await context.newPage();
        page.on('pageerror', error => report.errors.push(error.message));
        const palette = sitePalettes[mode];
        const tokens = { ...palette.tokens, ...palette.siteOverrides, ...(fixture === 'newsreader' ? { '--font-sans': '"Newsreader Variable", serif', '--font-display': '"Newsreader Variable", serif' } : {}) };
        const fonts = await loadThemeFonts(tokens);
        if (fixture === 'default') {
          assert.equal(fonts.key, 'Inter');
          const bytes = await fs.readFile(new URL('../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2', import.meta.url));
          assert.ok(fonts.css.includes(`font-family:'Inter';font-style:normal;font-weight:400;font-display:swap;src:url('data:font/woff2;base64,${bytes.toString('base64')}')`));
        } else for (const style of ['normal', 'italic']) {
          const bytes = await fs.readFile(new URL(`../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-${style}.woff2`, import.meta.url));
          assert.ok(fonts.css.includes(`font-family:'Newsreader Variable';font-style:${style};font-weight:200 800;font-display:swap;src:url('data:font/woff2;base64,${bytes.toString('base64')}')`), style + ': use exact declared font bytes.');
        }
        const html = renderPlaygroundHtml({ mode, themeName: fixture === 'default' ? 'Artulo default' : 'Newsreader font fixture', tokens, fonts });
        await page.setContent(html);
        await expect(page.locator('.block')).toHaveCount(8);
        if (fixture === 'newsreader') await page.locator('.block h2').first().evaluate(node => { node.style.fontStyle = 'italic'; });
        const fontEvidence = await page.evaluate(async ({ fixture, tokens }) => {
          const family = fixture === 'default' ? 'Inter' : 'Newsreader Variable';
          await document.fonts.load(`400 14px "${family}"`);
          if (fixture === 'newsreader') await document.fonts.load(`italic 600 17px "${family}"`);
          await document.fonts.ready;
          return { body: getComputedStyle(document.body).fontFamily, headingStyle: getComputedStyle(document.querySelector('.block h2')).fontStyle, colorScheme: getComputedStyle(document.documentElement).colorScheme, tokens: Object.fromEntries(Object.keys(tokens).filter(key => key.startsWith('--font-')).map(key => [key, getComputedStyle(document.documentElement).getPropertyValue(key).trim()])), faces: [...document.fonts].filter(font => font.family.replace(/["']/g, '') === family).map(font => ({ family: font.family, style: font.style, status: font.status })) };
        }, { fixture, tokens });
        for (const [key, value] of Object.entries(tokens).filter(([key]) => key.startsWith('--font-'))) assert.equal(fontEvidence.tokens[key], value);
        assert.equal(fontEvidence.colorScheme, mode);
        assert.ok(fontEvidence.faces.some(face => face.style === 'normal' && face.status === 'loaded'));
        if (fixture === 'default') assert.match(fontEvidence.body, /^Inter,/);
        else {
          assert.match(fontEvidence.body, /Newsreader Variable/);
          assert.equal(fontEvidence.headingStyle, 'italic');
          assert.ok(fontEvidence.faces.some(face => face.style === 'italic' && face.status === 'loaded'));
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await capture(page, fixture + '-' + mode, false);
        const updates = page.getByRole('checkbox', { name: 'Keep me in the loop', exact: true });
        const target = await updates.boundingBox();
        assert.ok(target && target.width >= 44 && target.height >= 44);
        await updates.click({ position: { x: 3, y: 3 } });
        await expect(updates).toBeChecked();
        await updates.press('Space');
        await expect(updates).not.toBeChecked();
        const workspace = page.getByLabel('Workspace name', { exact: true });
        const email = page.getByLabel('Email address', { exact: true });
        const save = page.getByRole('button', { name: 'Save workspace', exact: true });
        await save.focus(); await save.press('Enter');
        assert.equal(await workspace.evaluate(input => input.validity.valueMissing), true);
        await workspace.fill('Offline studio'); await workspace.press('Tab'); await expect(email).toBeFocused();
        await email.fill('invalid-email'); await email.press('Enter');
        assert.equal(await email.evaluate(input => input.validity.typeMismatch), true);
        assert.equal(await workspace.inputValue(), 'Offline studio');
        await email.fill('studio@example.test'); await email.press('Enter');
        await expect(page.locator('.block-form [role="status"]')).toHaveText('Workspace saved in this preview. No data was sent.');
        const overview = page.getByRole('tab', { name: 'Overview', exact: true });
        await overview.focus(); await overview.press('ArrowRight');
        await expect(page.getByRole('tab', { name: 'Activity', exact: true })).toHaveAttribute('aria-selected', 'true');
        const opener = page.getByRole('button', { name: 'Open dialog', exact: true });
        await opener.focus(); await opener.press('Enter');
        const dialog = page.getByRole('dialog', { name: 'A moment to focus', exact: true });
        await expect(dialog).toBeVisible();
        await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(dialog.getByRole('button', { name: 'Looks good', exact: true })).toBeFocused();
        await capture(page, fixture + '-dialog-' + mode, true);
        await page.keyboard.press('Escape'); await expect(dialog).toBeHidden(); await expect(opener).toBeFocused();
        report.views.push({ fixture, mode, width, htmlSha256: hash(html), fontEvidence, keyboardFormAndDialog: true });
        assert.deepEqual(report.networkRequests, []);
        assert.deepEqual(report.errors, []);
      } finally { await context.close(); }
    }
    assert.equal(report.listenAttempts, 0);
    report.status = 'passed';
  } catch (error) { report.status = 'failed'; report.error = String(error); throw error; }
  finally {
    try { await browser?.close(); }
    finally {
      net.Server.prototype.listen = originalListen;
      report.finishedAt = new Date().toISOString();
      await fs.writeFile(new URL('results.json', output), JSON.stringify(report, null, 2) + '\n');
      await fs.writeFile(new URL('spacing-input.json', output), JSON.stringify({ states, requiredStates: ['default-light', 'default-dark', 'newsreader-light', 'newsreader-dark', 'default-dialog-light', 'default-dialog-dark', 'newsreader-dialog-light', 'newsreader-dialog-dark'], context: report.scope }, null, 2) + '\n');
    }
  }
});
