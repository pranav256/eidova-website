import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium, expect } from '@playwright/test';
import { browserLaunchOptions } from './verification-config.mjs';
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

test('the original website preview waits for hydration before starting its frame', () => {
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
  assert.equal(elements(html, 'iframe').length, 0, 'Mount the frame after hydration so its load event cannot be missed.');
  assert.match(html, /Loading website preview/);
});

test('standalone preview becomes ready after delayed hydration and reload while retaining isolation', { timeout: 45000 }, async () => {
  const component = fileURLToPath(new URL('../src/migration/WebsitePreview.client.tsx', import.meta.url));
  const require = createRequire(import.meta.url);
  const React = require('react');
  const { renderToString } = require('react-dom/server');
  const compiled = await build({ entryPoints: [component], bundle: true, write: false, platform: 'node', format: 'cjs', jsx: 'automatic', external: ['react', 'react/jsx-runtime', 'react-dom'] });
  const module = { exports: {} };
  new Function('require', 'module', 'exports', compiled.outputFiles[0].text)(require, module, module.exports);
  const props = { title: 'Example', url: '/preview.html' };
  const html = renderToString(React.createElement(module.exports.WebsitePreview, props));
  const script = await build({ stdin: { resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
    import React from 'react';
    import { hydrateRoot } from 'react-dom/client';
    import { WebsitePreview } from ${JSON.stringify(component.replaceAll('\\', '/'))};
    hydrateRoot(document.querySelector('#root'), React.createElement(WebsitePreview, ${JSON.stringify(props)}));
  ` }, bundle: true, write: false, platform: 'browser', format: 'iife', jsx: 'automatic' });
  const server = createServer((request, response) => {
    if (request.url === '/client.js') {
      response.writeHead(200, { 'Content-Type': 'text/javascript' });
      response.end(script.outputFiles[0].contents);
    } else if (request.url === '/preview.html') {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': standalone.value });
      response.end('<!doctype html><html lang="en"><title>Isolated preview fixture</title><p>Isolated preview fixture</p></html>');
    } else {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end(`<!doctype html><html lang="en"><title>Preview readiness fixture</title><div id="root">${html}</div><script src="/client.js"></script></html>`);
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch(browserLaunchOptions());
    for (const colorScheme of ['dark', 'light']) for (const width of [1440, 390]) {
      const context = await browser.newContext({ viewport: { width, height: 960 }, colorScheme });
      let release;
      const gate = new Promise(resolve => { release = resolve; });
      let scriptRequested;
      const requested = new Promise(resolve => { scriptRequested = resolve; });
      try {
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/client.js', async route => { scriptRequested(); await gate; await route.continue(); });
        await page.goto(origin, { waitUntil: 'commit' });
        await requested;
        const preview = page.getByRole('region', { name: 'Example website preview', exact: true });
        const status = preview.getByRole('status');
        const frame = preview.locator('iframe');
        await expect(status).toHaveText('Loading website preview…');
        if (await frame.count()) {
          await expect(frame.contentFrame().getByText('Isolated preview fixture', { exact: true })).toBeVisible();
          await expect.poll(() => frame.contentFrame().locator('body').evaluate(() => document.readyState)).toBe('complete');
        }
        release();
        await expect(status).toHaveText('Example preview · available desktop width');
        await expect(frame).toHaveAttribute('src', props.url);
        await expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-forms allow-downloads');
        await expect(frame).toHaveAttribute('referrerpolicy', 'no-referrer');
        assert.equal(await frame.contentFrame().locator('body').evaluate(() => window.origin), 'null');
        await preview.getByRole('button', { name: 'Mobile', exact: true }).click();
        await expect(status).toHaveText('Example preview · mobile width');
        const original = await frame.elementHandle();
        await preview.getByRole('button', { name: 'Reload preview', exact: true }).click();
        await expect.poll(() => original.evaluate(node => node.isConnected)).toBe(false);
        await expect(status).toHaveText('Example preview · mobile width');
        assert.deepEqual(errors, []);
      } finally { release(); await context.close(); }
    }
  } finally {
    await browser?.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
