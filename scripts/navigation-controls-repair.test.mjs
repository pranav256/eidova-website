import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const root = fileURLToPath(new URL('../src/', import.meta.url));
const cache = new Map();
let selection;

function load(path) {
  if (cache.has(path)) return cache.get(path);
  const exports = {};
  const code = ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Script(code, { filename: path }).runInNewContext({
    exports, URL, URLSearchParams,
    require(name) {
      if (name.endsWith('SiteThemeProvider')) return { useSiteTheme: () => selection };
      if (name.endsWith('/components/ui/button')) return { Button: ({ variant: _variant, ...props }) => React.createElement('button', props) };
      if (name.endsWith('/components/ui/input')) return { Input: props => React.createElement('input', props) };
      if (!name.startsWith('.')) return require(name);
      const target = resolve(dirname(path), name);
      return load(target + (existsSync(target + '.ts') ? '.ts' : '.tsx'));
    },
  });
  cache.set(path, exports);
  return exports;
}

test('applying a theme keeps settings in a closed menu, including while another theme loads', () => {
  const { ThemeControls } = load(resolve(root, 'site-theme/ThemeControls.tsx'));
  for (const pending of [null, 'artistic']) {
    selection = { theme: { id: 'draft-tallymark', title: 'Tallymark' }, appearance: 'system', pending };
    const html = renderToStaticMarkup(React.createElement(ThemeControls));
    assert.match(html, /<details class="design-menu" name="site-menu"><summary aria-label="Website design settings"/);
    assert.match(html, /<[/]summary><aside[^>]+>.*Reset website design.*<[/]aside><[/]details>/);
  }
});

test('design-controls catalog link renders the current appearance in server HTML and follows apply/reset state', () => {
  const { ThemeControls } = load(resolve(root, 'site-theme/ThemeControls.tsx'));
  for (const [id, appearance] of [['artistic', 'dark'], ['cosmic', 'light'], ['eidova-default', 'system']]) {
    selection = { theme: { id, title: id }, appearance, pending: null };
    const html = renderToStaticMarkup(React.createElement(ThemeControls));
    const anchor = html.match(/<a\b[^>]*class="site-theme-catalog-link"[^>]*>Browse all themes<\/a>/)?.[0];
    assert.ok(anchor, 'Exercise the actual ThemeControls catalog anchor');
    const href = anchor.match(/href="([^"]+)"/)[1].replaceAll('&amp;', '&');
    const url = new URL(href, 'https://eidova.test');
    assert.equal(url.pathname, '/themes');
    assert.equal(url.searchParams.get('theme'), id);
    assert.equal(url.searchParams.get('mode'), appearance);
  }
});

test('appearance has one exact visible label independent of the option text', () => {
  const { ThemeControls } = load(resolve(root, 'site-theme/ThemeControls.tsx'));
  selection = { theme: { id: 'artistic', title: 'Artistic' }, appearance: 'dark', pending: null };
  const html = renderToStaticMarkup(React.createElement(ThemeControls));
  const selectId = html.match(/<select\b[^>]*id="([^"]+)"/)?.[1];
  assert.ok(selectId, 'Appearance select needs its native label connection');
  const label = [...html.matchAll(/<label\b[^>]*for="([^"]+)"[^>]*>([\s\S]*?)<\/label>/g)]
    .find(match => match[1] === selectId);
  assert.ok(label, 'The visible label must reference the actual select');
  assert.equal(label[2].replace(/<[^>]*>/g, '').trim(), 'Appearance');
});

test('the reused navigation link preserves raw/external targets and anchor attributes', () => {
  const { ThemeNavigationLink } = load(resolve(root, 'site-theme/ThemeNavigation.tsx'));
  selection = { theme: { id: 'cosmic' }, appearance: 'light' };
  for (const href of ['/AGENTS.md', '/llms.txt', '/api/resources/websites/artistic/file?path=styles.css', 'https://example.com/docs?mode=dark', '#source']) {
    const html = renderToStaticMarkup(React.createElement(ThemeNavigationLink, { href, target: '_blank', rel: 'noopener', download: true }, 'Source'));
    assert.ok(html.includes(`href="${href.replaceAll('&', '&amp;')}"`), href);
    assert.ok(html.includes('target="_blank"') && html.includes('rel="noopener"') && html.includes('download=""'));
  }
});
