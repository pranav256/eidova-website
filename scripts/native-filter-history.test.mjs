import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { chromium, expect } from '@playwright/test';
import { browserLaunchOptions } from './verification-config.mjs';

const require = createRequire(import.meta.url);
const component = fileURLToPath(new URL('../src/migration/NativeFilterForm.client.tsx', import.meta.url));
const website = fileURLToPath(new URL('../', import.meta.url));
const types = ['all', 'website-themes', 'published-themes', 'theme-candidates', 'design-systems', 'templates', 'plugins', 'skills', 'catalogs'];
const escapeHtml = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

test('native GET form history restores URL filters after browser restoration without erasing ordinary drafts', async () => {
  const compiled = await build({ entryPoints: [component], bundle: true, write: false, platform: 'node', format: 'cjs', jsx: 'automatic', external: ['react', 'react/jsx-runtime'] });
  const module = { exports: {} };
  new Function('require', 'module', 'exports', compiled.outputFiles[0].text)(require, module, module.exports);
  const { NativeFilterForm } = module.exports;
  const script = await build({ stdin: { resolveDir: website, contents: `
    import React from 'react';
    import { hydrateRoot } from 'react-dom/client';
    import { NativeFilterForm } from ${JSON.stringify(component.replaceAll('\\', '/'))};
    hydrateRoot(document.querySelector('#root'), React.createElement(NativeFilterForm, JSON.parse(document.querySelector('#props').textContent)));
    window.historyEvents = [];
    addEventListener('pageshow', event => window.historyEvents.push({ type: 'pageshow', persisted: event.persisted }));
  ` }, bundle: true, write: false, platform: 'browser', format: 'iife', jsx: 'automatic' });
  const requests = [];
  const server = createServer((request, response) => {
    if (request.url === '/client.js') {
      response.writeHead(200, { 'Content-Type': 'text/javascript' }); response.end(script.outputFiles[0].contents); return;
    }
    const url = new URL(request.url, 'http://fixture.test');
    const query = (url.searchParams.get('q') || '').slice(0, 200);
    const kind = types.includes(url.searchParams.get('kind')) ? url.searchParams.get('kind') : 'all';
    requests.push({ method: request.method, path: url.pathname, params: [...url.searchParams] });
    const props = { action: '/resources', method: 'get', dangerouslySetInnerHTML: { __html:
      `<input type="hidden" name="theme" value="kami"><input type="hidden" name="mode" value="dark">
      <label>Search resources<input name="q" type="search" maxlength="200" value="${escapeHtml(query)}"></label>
      <label>Resource type<select name="kind">${types.map(value => `<option value="${value}"${value === kind ? ' selected' : ''}>${value}</option>`).join('')}</select></label>
      <button type="submit">Search resources</button><button type="reset">Reset fields</button>` } };
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(`<!doctype html><html lang="en"><head><title>Native filter history contract</title></head><body>
      <div id="root">${renderToString(React.createElement(NativeFilterForm, props))}</div>
      <p id="results">${escapeHtml(query)}|${kind}</p>
      <a href="/resources">Clear filters</a><a href="/resources?${escapeHtml(new URLSearchParams({ q: query, kind, page: '2' }).toString())}">Next page</a>
      <script id="props" type="application/json">${JSON.stringify(props).replaceAll('<', '\\u003c')}</script><script src="/client.js"></script>
      </body></html>`);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    for (const bfcache of [false, true]) {
      const options = browserLaunchOptions();
      if (bfcache) {
        // The headless shell does not restore pages from the back-forward cache.
        if (!options.executablePath) options.channel ??= 'chromium';
        options.ignoreDefaultArgs = ['--disable-back-forward-cache'];
      }
      browser = await chromium.launch(options);
      const context = await browser.newContext({ serviceWorkers: 'block' });
      try {
        const page = await context.newPage(), errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const query = page.getByRole('searchbox', { name: 'Search resources', exact: true });
        const kind = page.getByRole('combobox', { name: 'Resource type', exact: true });
        async function submit(text, type) {
          await query.fill(text); await kind.selectOption(type);
          await Promise.all([
            page.waitForURL(url => url.searchParams.get('q') === text && url.searchParams.get('kind') === type, { waitUntil: 'domcontentloaded' }),
            page.getByRole('button', { name: 'Search resources', exact: true }).click(),
          ]);
          await expect(page.locator('#results')).toHaveText(`${text}|${type}`);
        }
        async function traverse(direction, text, type) {
          await page.evaluate(direction => history[direction](), direction);
          await page.waitForFunction(({ text, type }) => new URL(location.href).searchParams.get('q') === text && new URL(location.href).searchParams.get('kind') === type, { text, type });
          await expect(page.locator('#results')).toHaveText(`${text}|${type}`);
          await expect(query).toHaveValue(text); await expect(kind).toHaveValue(type);
        }
        await page.goto(origin + '/resources?q=parchment&kind=all');
        await submit('agentic', 'catalogs');
        await traverse('back', 'parchment', 'all');
        if (bfcache) assert.ok(await page.evaluate(() => historyEvents.some(event => event.persisted)), 'Exercise an actual persisted pageshow.');
        else assert.equal(await page.evaluate(() => performance.getEntriesByType('navigation')[0].type), 'back_forward');
        await traverse('forward', 'agentic', 'catalogs');
        await page.reload(); await expect(query).toHaveValue('agentic'); await expect(kind).toHaveValue('catalogs');
        await query.fill('unsubmitted query'); await kind.selectOption('skills');
        await page.evaluate(() => history.pushState(null, '', '#draft')); await page.evaluate(() => history.back());
        await page.waitForFunction(() => !location.hash);
        await expect(query).toHaveValue('unsubmitted query'); await expect(kind).toHaveValue('skills');
        await page.getByRole('button', { name: 'Reset fields', exact: true }).click();
        await expect(query).toHaveValue('agentic'); await expect(kind).toHaveValue('catalogs');
        let previousKind = 'catalogs';
        for (const value of types) {
          await submit('agentic', value);
          await traverse('back', 'agentic', previousKind);
          await traverse('forward', 'agentic', value);
          previousKind = value;
        }
        await page.getByRole('link', { name: 'Next page' }).click(); await expect(query).toHaveValue('agentic'); await expect(kind).toHaveValue('catalogs');
        await query.fill('draft on pagination');
        await page.evaluate(() => { const url = new URL(location.href); url.searchParams.set('page', '3'); history.pushState(null, '', url); history.back(); });
        await expect(query).toHaveValue('draft on pagination');
        await page.goto(origin + '/resources?q=parchment&q=ignored&kind=plugins&kind=skills');
        await submit('agentic', 'all'); await traverse('back', 'parchment', 'plugins');
        await page.getByRole('link', { name: 'Clear filters' }).click(); await expect(query).toHaveValue(''); await expect(kind).toHaveValue('all');
        await page.goto(origin + '/resources?q=parchment&kind=all');
        await query.fill('draft before theme event'); await kind.selectOption('skills');
        await page.evaluate(() => { const url = new URL(location.href); url.searchParams.set('theme', 'cosmic'); history.replaceState(null, '', url); dispatchEvent(new PopStateEvent('popstate')); });
        await expect(query).toHaveValue('draft before theme event'); await expect(kind).toHaveValue('skills');
        await page.evaluate(() => { const url = new URL(location.href); url.searchParams.set('q', 'agentic'); history.pushState(null, '', url); dispatchEvent(new PopStateEvent('popstate')); });
        await expect(query).toHaveValue('agentic'); await expect(kind).toHaveValue('skills');
        await page.evaluate(() => {
          const url = new URL(location.href); url.searchParams.set('q', 'parchment');
          history.pushState(null, '', url); dispatchEvent(new PopStateEvent('popstate'));
          const input = document.querySelector('input[name="q"]');
          input.value = 'typed after history event'; input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 0)));
        await expect(query).toHaveValue('typed after history event'); await expect(kind).toHaveValue('skills');
        assert.deepEqual(errors, []);
      } finally { await context.close(); await browser.close(); browser = undefined; }
    }
    assert.ok(requests.filter(request => request.params.some(([name, value]) => name === 'q' && value === 'agentic')).every(request => request.method === 'GET'));
    assert.ok(requests.some(request => request.params.some(([name, value]) => name === 'theme' && value === 'kami')));
    const contextlessHtml = renderToString(React.createElement(NativeFilterForm, { action: '/resources', children: React.createElement('input', { type: 'search', name: 'q', defaultValue: 'server' }) }));
    assert.match(contextlessHtml, /<form action="\/resources">/); assert.match(contextlessHtml, /name="q"[^>]*value="server"/);
  } finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
});
