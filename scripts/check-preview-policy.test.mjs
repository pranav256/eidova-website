import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Script } from 'node:vm';
import ts from 'typescript';
import { elements } from './overhaul-public-contracts.mjs';
import test from 'node:test';
import nextConfig from '../next.config.ts';
import brand from '../src/brand.json' with { type: 'json' };

const policies = (await nextConfig.headers()).flatMap(route => route.headers
  .filter(header => header.key.toLowerCase() === 'content-security-policy')
  .map(header => ({ route: route.source, value: header.value })));
const standalone = policies.find(policy => policy.route === '/theme-assets/:id/:revision([a-f0-9]{64})/source/:path*');
assert.ok(standalone, 'Original website source responses need their own scoped preview policy.');
const directives = new Map(standalone.value.split(';').filter(value => value.trim()).map(value => {
  const [name, ...tokens] = value.trim().split(/\s+/);
  return [name, tokens];
}));
const allowedCapabilities = ['allow-downloads', 'allow-forms', 'allow-scripts'];

test('plain source documentation can use the existing host icon without redirecting missing assets', async () => {
  const redirects = await nextConfig.redirects();
  assert.deepEqual(redirects.find(route => route.source === '/favicon.ico'), {
    source: '/favicon.ico', destination: '/logo.svg', permanent: true,
  });
  assert.equal(redirects.filter(route => route.destination === '/logo.svg').length, 1,
    'Only the exact favicon path may redirect to the host icon.');
});

test('standalone source sandbox permits downloads while retaining an opaque origin and navigation restrictions', () => {
  assert.deepEqual(directives.get('sandbox')?.toSorted(), allowedCapabilities,
    'Downloads must work without same-origin, storage, popup, modal or top-navigation capabilities.');
  assert.deepEqual(policies.map(policy => policy.route), [standalone.route],
    'This exception belongs only to versioned original source, not the host application or other assets.');
});

test('standalone preview retains restrictive network, embedding, base and form policies', () => {
  for (const name of ['default-src', 'connect-src', 'form-action', 'object-src', 'frame-src', 'base-uri']) {
    assert.deepEqual(directives.get(name), ["'none'"], `${name} must remain denied.`);
  }
  for (const name of ['script-src', 'style-src']) assert.deepEqual(directives.get(name), ["'self'", "'unsafe-inline'"]);
  for (const name of ['img-src', 'media-src']) assert.deepEqual(directives.get(name), ["'self'", 'data:', 'blob:']);
  assert.deepEqual(directives.get('font-src'), ["'self'", 'data:']);
});

test('the original website iframe independently permits downloads with the same narrow capabilities', async () => {
  const require = createRequire(import.meta.url);
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const source = readFileSync(new URL('../src/migration/WebsitePreview.client.tsx', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  });
  const exports = {};
  new Script(outputText).runInNewContext({ exports, require(name) {
    if (name.endsWith('/brand.json')) return { default: brand };
    return name.endsWith('/ui/button') ? { Button: () => null } : require(name);
  } });
  const url = '/theme-assets/example/source/index.html';
  const html = renderToStaticMarkup(React.createElement(exports.WebsitePreview, { url, title: 'Example' }));
  const frames = elements(html, 'iframe');
  assert.equal(frames.length, 1, 'Verify the actual standalone website iframe.');
  assert.equal(frames[0].src, url);
  const { sandbox } = frames[0];
  assert.ok(sandbox, 'An explicit sandbox must remain on the standalone iframe.');
  assert.deepEqual(sandbox.split(/\s+/).toSorted(), allowedCapabilities,
    'An iframe can independently block downloads even when its response CSP permits them.');
  assert.equal(frames[0].referrerpolicy, 'no-referrer');
});
