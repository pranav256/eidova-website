import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';

const assetReads = [];

// Match Vite's raw licenses while exercising actual font files in Node.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === './playground-fonts' || specifier === './design-catalog') return nextResolve(specifier + '.ts', context);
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

const nativeFetch = globalThis.fetch;
let failNextFontFile = '';
globalThis.fetch = async (source, options) => {
  const url = new URL(String(source));
  if (url.protocol !== 'file:') return nativeFetch(source, options);
  assetReads.push(url.href);
  if (failNextFontFile && url.pathname.includes(failNextFontFile)) {
    failNextFontFile = '';
    throw new TypeError('Failed to fetch');
  }
  return new Response(readFileSync(url));
};

const { defaultPlaygroundAppearance, playgroundModules, renderPlaygroundHtml } = await import('../src/playground-model.ts');
const { loadPlaygroundFonts, playgroundFontKey, playgroundFonts } = await import('../src/playground-fonts.ts');

test('the tryout starts with all eight existing modules', () => {
  assert.deepEqual(playgroundModules.map(module => module.kind), ['buttons', 'card', 'form', 'table', 'tabs', 'accordion', 'dialog', 'metrics']);
  assert.equal(defaultPlaygroundAppearance.bodyFont, 'inter');
  assert.equal(defaultPlaygroundAppearance.headingFont, 'inter');
});

test('font bytes stay unloaded until selected and each family loads once', async () => {
  assert.equal(assetReads.length, 0);
  assert.deepEqual(await loadPlaygroundFonts(['system', 'system']), { key: '', css: '' });
  assert.equal(assetReads.length, 0);
  const [first, second] = await Promise.all([loadPlaygroundFonts(['inter', 'inter']), loadPlaygroundFonts(['inter'])]);
  assert.deepEqual(first, second);
  assert.equal(assetReads.length, 3);
  assert.ok(assetReads.every(url => url.includes('/@fontsource/inter/')));
  await loadPlaygroundFonts(['inter', 'system']);
  assert.equal(assetReads.length, 3);
  assert.equal(playgroundFontKey(['inter', 'newsreader']), playgroundFontKey(['newsreader', 'inter', 'inter']));
});

test('a failed selected font fetch can retry without reloading the page', async () => {
  const regularFile = 'space-mono-latin-400-normal.woff2';
  const before = assetReads.filter(url => url.includes(regularFile)).length;
  failNextFontFile = regularFile;
  await assert.rejects(loadPlaygroundFonts(['space-mono', 'space-mono']), /Failed to fetch/);
  const fonts = await loadPlaygroundFonts(['space-mono', 'space-mono']);
  assert.equal(assetReads.filter(url => url.includes(regularFile)).length - before, 2);
  assert.equal((fonts.css.match(/@font-face/g) ?? []).length, 2);
  assert.equal((fonts.css.match(/bundled font license/g) ?? []).length, 1);
  assert.ok(renderPlaygroundHtml({ bodyFont: 'space-mono', headingFont: 'space-mono' }, { mode: 'light', themeName: 'My theme', fonts }).includes('Eidova Space Mono'));
});

test('the preview embeds only selected font families and exact licenses', async () => {
  assert.equal(playgroundFonts.length, 8);
  for (const font of playgroundFonts) {
    const appearance = { bodyFont: font.id, headingFont: font.id };
    const before = new Set(assetReads);
    const fonts = await loadPlaygroundFonts([font.id, font.id]);
    assert.ok(assetReads.filter(url => !before.has(url)).every(url => url.includes('/' + font.id + '/')));
    const html = renderPlaygroundHtml(appearance, { mode: 'light', themeName: 'My theme', fonts });
    assert.ok(html.includes('--font-sans:' + font.family));
    assert.ok(html.includes('--font-display:' + font.family));
    const sources = [...html.matchAll(/src:url\('(data:font\/woff2;base64,([^']+))'\)/g)];
    if (font.id === 'system') {
      assert.equal(sources.length, 0);
      assert.doesNotMatch(html, /bundled font license|@font-face/);
    } else {
      const owner = font.id === 'newsreader' || font.id === 'jetbrains-mono' ? '@fontsource-variable' : '@fontsource';
      const license = readFileSync(new URL('../node_modules/' + owner + '/' + font.id + '/LICENSE', import.meta.url), 'utf8');
      assert.ok(html.includes(license));
      assert.equal((html.match(/bundled font license/g) ?? []).length, 1);
      assert.equal(new Set(sources.map(source => source[1])).size, sources.length);
      for (const source of sources) assert.equal(Buffer.from(source[2], 'base64').subarray(0, 4).toString(), 'wOF2');
      if (font.id === 'newsreader') assert.ok(html.includes('font-weight:200 800;'));
      if (font.id === 'jetbrains-mono') assert.ok(html.includes('font-weight:100 800;'));
    }
    assert.doesNotMatch(html, /(?:src|href)=["']https?:/);
  }
});

test('rendering rejects missing or stale selected-font assets', async () => {
  const options = { mode: 'light', themeName: 'My theme' };
  assert.throws(() => renderPlaygroundHtml(defaultPlaygroundAppearance, options), /Load the selected fonts/);
  const fonts = await loadPlaygroundFonts(['inter', 'newsreader']);
  assert.throws(() => renderPlaygroundHtml({ ...defaultPlaygroundAppearance, bodyFont: 'doto' }, { ...options, fonts }), /Load the selected fonts/);
});

test('all modules keep native interactions, escaping and selected semantic surfaces', async () => {
  const fonts = await loadPlaygroundFonts(['inter']);
  const html = renderPlaygroundHtml(defaultPlaygroundAppearance, {
    mode: 'dark',
    themeName: '</footer><script>alert(1)</script>',
    fonts,
    tokens: { '--background': '#102030', '--foreground': '#f4f5f6', '--primary': '</style><script>alert(1)</script>' },
  });
  assert.equal((html.match(/class="block block-/g) ?? []).length, 8);
  for (const module of playgroundModules) assert.ok(html.includes('id="block-' + module.kind + '-title"'));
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
  const fonts = await loadPlaygroundFonts(['system']);
  const html = renderPlaygroundHtml({ bodyFont: 'system', headingFont: 'system' }, { mode: 'light', themeName: 'My theme', fonts });
  assert.ok(html.includes("type:'eidova-preview-height'"));
  assert.ok(html.includes('document.body.getBoundingClientRect().height'));
  assert.ok(html.includes('new ResizeObserver(reportHeight).observe(document.body)'));
  assert.ok(html.includes('document.fonts.ready.then(reportHeight)'));
  assert.ok(html.includes("type:'eidova-preview-dialog-open'"));
  assert.ok(html.includes("type:'eidova-preview-dialog-close'"));
  assert.ok(html.includes("dialog.addEventListener('close'"));
  assert.equal((html.match(/postMessage/g) ?? []).length, 3);
  assert.doesNotMatch(html, /addEventListener\('message'/);
});
