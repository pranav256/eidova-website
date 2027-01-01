import assert from 'node:assert/strict';
import test from 'node:test';
import ts from 'typescript';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { assertOpaquePreview, assertResourceBytes } from './resources-gate-contract.mjs';
import { browserLaunchOptions } from './verification-config.mjs';

test('actual gate rejects nonproduction identity before metadata or browser launch', async () => {
  const requests = [];
  const server = createServer((request, response) => {
    requests.push(request.url);
    response.writeHead(200, { 'Content-Type': 'text/html' });
    response.end('<!doctype html><title>Artulo</title><script src="/@vite/client"></script><main><h1>Resources</h1></main>');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const result = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, ['scripts/review-resources.mjs', '--catalog-only'], {
        cwd: new URL('../', import.meta.url), env: { ...process.env, REVIEW_URL: `http://127.0.0.1:${server.address().port}`,
          BROWSER_EXECUTABLE: 'Z:/must-not-launch/nonexistent-chromium.exe' }, stdio: ['ignore', 'pipe', 'pipe'] });
      let output = '';
      child.stdout.on('data', bytes => { output += bytes; }); child.stderr.on('data', bytes => { output += bytes; });
      child.on('error', reject); child.on('close', code => resolve({ code, output }));
    });
    assert.notEqual(result.code, 0);
    assert.match(result.output, /Production build identity unavailable/);
    assert.doesNotMatch(result.output, /browserType\.launch|Executable doesn't exist|must-not-launch/);
    assert.deepEqual(requests, ['/']);
  } finally { await new Promise(resolve => server.close(resolve)); }
});

test('source-byte checks reject same-length corruption and missing authoritative digest', () => {
  const bytes = Buffer.from('original'), file = { path: 'SKILL.md', bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
  assertResourceBytes(bytes, file);
  assert.throws(() => assertResourceBytes(Buffer.from('corrupt!'), file), /digest/);
  assert.throws(() => assertResourceBytes(bytes, { ...file, sha256: undefined }), /digest required/);
});

test('direct HTML preview must retain opaque sandbox and blocked network actions', () => {
  const response = policy => ({ status: 200, headers: new Headers({ 'Content-Type': 'text/html', 'Content-Security-Policy': policy }) });
  assertOpaquePreview(response("sandbox allow-scripts allow-forms; connect-src 'none'"));
  assert.throws(() => assertOpaquePreview(response("sandbox allow-scripts allow-same-origin; connect-src 'none'")));
  assert.throws(() => assertOpaquePreview(response("sandbox allow-scripts; connect-src https:")));
});

async function gateHelper(name) {
  const source = await readFile(new URL('./review-resources.mjs', import.meta.url), 'utf8');
  const tree = ts.createSourceFile('review-resources.mjs', source, ts.ScriptTarget.Latest, true);
  const helpers = [];
  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) helpers.push(node);
    ts.forEachChild(node, visit);
  }
  visit(tree);
  assert.equal(helpers.length, 1, `Expected one ${name} helper`);
  // Exercise the gate's actual helpers without running its full live matrix at import time.
  return `return (${helpers[0].getText(tree)});`;
}

test('Connect measures the nearest painted surface, hover and independent keyboard focus', async () => {
  const { chromium, expect } = await import('@playwright/test');
  const check = new Function('assert', 'expect', await gateHelper('assertConnectContrast'))(assert, expect);
  const browser = await chromium.launch(browserLaunchOptions());
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    await page.setContent(`<style>
      body { background: black; } .site-theme-frame { background: white; }
      a { color: black; font-size: 14px; } a:hover { color: white; background: black; }
      a:focus-visible:not(:hover) { color: navy; }
    </style><div class="site-theme-frame"><header><a href="/setup" class="connect-link">Connect agent</a></header></div>`);
    const { states } = await check(page);
    assert.deepEqual(states.map(({ state, contrast }) => [state, Math.round(contrast)]),
      [['normal', 21], ['hover', 21], ['keyboard-focus', 16]]);
    await page.locator('.connect-link').blur();
    await page.addStyleTag({ content: 'header { background: #222; }' });
    await assert.rejects(check(page), /normal: Connect contrast/);
    await page.addStyleTag({ content: 'header { background: linear-gradient(white, black); }' });
    await assert.rejects(check(page), /background image/);
  } finally { await browser.close(); }
});

test('actual resource submit handles wrapping labels and waits for the requested native results', async () => {
  const { chromium, expect } = await import('@playwright/test');
  const submit = new Function('expect', 'results', 'groups', await gateHelper('submit'))(expect,
    async (page, { query, kind }) => {
      assert.equal(new URL(page.url()).searchParams.get('q'), query);
      assert.equal(new URL(page.url()).searchParams.get('kind'), kind);
      await expect(page.locator('#observed')).toHaveText(`${query}|${kind}`);
    }, (query, kind) => ({ query, kind }));
  const requests = [];
  const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    requests.push(url.pathname + url.search);
    response.writeHead(200, { 'Content-Type': 'text/html' });
    response.end(`<!doctype html><html lang="en"><head><title>Resource submit contract</title></head><body>
      <form action="/resources"><label>Search resources<input type="search" name="q" value="${url.searchParams.get('q') || ''}"></label>
      <label for="resource-type">Resource type<select id="resource-type" name="kind"><option value="all">All resources</option><option value="catalogs" ${url.searchParams.get('kind') === 'catalogs' ? 'selected' : ''}>Catalog notes</option></select></label>
      <button type="submit">Search resources</button></form><p id="observed">${url.searchParams.get('q') || ''}|${url.searchParams.get('kind') || 'all'}</p></body></html>`);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser, context;
  try {
    browser = await chromium.launch(browserLaunchOptions());
    context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    page.setDefaultTimeout(1500);
    page.setDefaultNavigationTimeout(15000);
    await page.goto(`http://127.0.0.1:${server.address().port}/resources?limit=all`);
    assert.equal(await page.getByLabel('Resource type', { exact: true }).count(), 0);
    await submit(page, '', 'catalogs');
    await submit(page, 'parchment');
    await submit(page, 'agentic');
    assert.ok(requests.includes('/resources?q=parchment&kind=all'));
    assert.ok(requests.includes('/resources?q=agentic&kind=all'));
  } finally {
    await context?.close(); await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
});
