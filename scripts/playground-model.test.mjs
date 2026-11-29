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
const { playgroundModules, renderPlaygroundHtml } = await import('../src/playground-model.ts');
const { loadThemeFonts } = await import('../src/theme-fonts.ts');

test('the tryout keeps all eight existing modules', () => {
  assert.deepEqual(playgroundModules.map(module => module.kind), ['buttons', 'card', 'form', 'table', 'tabs', 'accordion', 'dialog', 'metrics']);
});

test('theme typography stays intact in both preview modes', async () => {
  for (const id of ['mistral-ai', 'arc', 'brutalism']) for (const mode of ['light', 'dark']) {
    const palette = palettes[id].modes[mode];
    const tokens = { ...palette.tokens, ...palette.siteOverrides };
    const fonts = await loadThemeFonts(tokens);
    const html = renderPlaygroundHtml({ mode, themeName: id, tokens, fonts });
    for (const property of ['--font-sans', '--font-display', '--font-mono']) {
      assert.ok(html.includes(`${property}:${tokens[property].replace(/[<>{};]/g, '')};`), `${id}/${mode} keeps ${property}`);
    }
  }
  assert.notEqual(palettes.arc.modes.light.tokens['--font-sans'], palettes.arc.modes.light.tokens['--font-display']);
});

test('the isolated preview bundles only font files used by its theme', async () => {
  const before = assetReads.length;
  const vaporwaveTokens = { ...palettes['template-html-ppt-vaporwave'].modes.light.tokens, ...palettes['template-html-ppt-vaporwave'].modes.light.siteOverrides };
  const vaporwaveFonts = await loadThemeFonts(vaporwaveTokens);
  assert.equal(vaporwaveFonts.key, 'Inter|Space Grotesk');
  assert.equal(assetReads.length - before, 2);
  assert.ok(assetReads.slice(before).every(path => path.includes('space-grotesk')));
  assert.ok(vaporwaveFonts.css.includes('SIL OPEN FONT LICENSE'));
  const html = renderPlaygroundHtml({ mode: 'light', themeName: 'Vaporwave', tokens: vaporwaveTokens, fonts: vaporwaveFonts });
  assert.equal((html.match(/@font-face/g) ?? []).length, 5);
  assert.match(html, /src:url\('data:font\/woff2;base64,/);
  assert.doesNotMatch(html, /src:url\(['"]?\/(?:node_modules|assets)\//);
  const geistTokens = { ...palettes['glassmorphic-dark'].modes.light.tokens, ...palettes['glassmorphic-dark'].modes.light.siteOverrides };
  assert.equal((await loadThemeFonts(geistTokens)).key, 'Geist|JetBrains Mono Variable');
});

test('all modules keep native interactions, escaping and selected semantic surfaces', async () => {
  const fontTokens = { ...palettes['mistral-ai'].modes.dark.tokens, ...palettes['mistral-ai'].modes.dark.siteOverrides };
  const tokens = { '--background': '#102030', '--foreground': '#f4f5f6', '--primary': '</style><script>alert(1)</script>' };
  const fonts = await loadThemeFonts(fontTokens);
  const html = renderPlaygroundHtml({ mode: 'dark', themeName: '</footer><script>alert(1)</script>', tokens, fonts });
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
  const fonts = await loadThemeFonts(palettes['mistral-ai'].modes.light.tokens);
  const html = renderPlaygroundHtml({ mode: 'light', themeName: 'My theme', fonts });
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
