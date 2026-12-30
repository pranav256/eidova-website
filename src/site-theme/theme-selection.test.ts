import assert from 'node:assert/strict';
import test from 'node:test';
import { canonicalContentHref, defaultAppearance, defaultThemeId, parseSavedThemeSelection, parseThemeSelection, readSavedThemeSelection, saveThemeSelection, shareThemeHref, themeNavigationHref, themeSelectionHref } from '../lib/theme-selection';
import { commitThemeAssets, isThemeAssetPath, parseSiteTheme, resolveSiteTheme, stageThemeAssets } from './assets';

const revision = 'a'.repeat(64);
const saved = { version: 1 as const, themeId: 'research-journal', appearance: 'dark' as const };
const descriptor = {
  id: 'research-journal', title: 'Research Journal', revision, layout: 'editorial',
  css: `/theme-assets/research-journal/${revision}/source/eidova.css`,
  fonts: [`/theme-assets/research-journal/${revision}/source/assets/body.woff2`], status: 'original',
};

test('dark is the default while explicit and remembered appearances are preserved', () => {
  assert.equal(defaultAppearance, 'dark');
  assert.equal(parseThemeSelection(new URLSearchParams()).appearance, 'dark');
  for (const appearance of ['light', 'dark', 'system'] as const) {
    assert.equal(parseThemeSelection(new URLSearchParams('mode=' + appearance), saved).appearance, appearance);
    assert.equal(parseThemeSelection(new URLSearchParams(), { ...saved, appearance }).appearance, appearance);
  }
  for (const mode of ['', 'invalid']) assert.equal(parseThemeSelection(new URLSearchParams('mode=' + mode), saved).appearance, 'system');
});

test('system reference routes carry appearance while preserving their section and canonical identity', () => {
  for (const route of ['/components', '/foundations']) {
    const href = themeNavigationHref(route + '#details', { theme: 'research-journal', mode: 'light' });
    assert.equal(href, route + '?theme=research-journal&mode=light#details');
    assert.equal(canonicalContentHref(href), route);
  }
});

test('explicit shared choices override remembered design and reset survives a saved choice', () => {
  const selected = parseThemeSelection(new URLSearchParams('theme=studio-tools&mode=light'), saved);
  assert.equal(selected.themeId, 'studio-tools');
  assert.equal(selected.appearance, 'light');
  const reset = parseThemeSelection(new URLSearchParams(`theme=${defaultThemeId}&mode=system`), saved);
  assert.equal(reset.themeId, null);
  assert.equal(reset.appearance, 'system');
  assert.equal(parseThemeSelection(new URLSearchParams(), saved).themeId, saved.themeId);
});

test('an invalid explicit theme cannot silently inherit a remembered selection', () => {
  const selection = parseThemeSelection(new URLSearchParams('theme=../private&mode=invalid'), saved);
  assert.equal(selection.themeId, null);
  assert.equal(selection.appearance, 'system');
  assert.equal(selection.invalidTheme, true);
});

test('sharing and canonicalization preserve content identity, pagination, search and fragments', () => {
  const href = themeSelectionHref('/themes/research-journal?page=2&q=book#source', saved);
  assert.equal(href, '/themes/research-journal?page=2&q=book&theme=research-journal&mode=dark#source');
  assert.equal(canonicalContentHref(href), '/themes/research-journal?page=2&q=book');
  assert.equal(shareThemeHref('https://eidova.test/docs?section=setup#codex', saved), 'https://eidova.test/docs?section=setup&theme=research-journal&mode=dark#codex');
  assert.equal(canonicalContentHref('/docs?theme=example&mode=dark&page-theme=old#setup'), '/docs');
  assert.equal(themeSelectionHref('https://external.test/read', saved), 'https://external.test/read');
});

test('blocked or corrupt storage leaves URL operation available', () => {
  assert.equal(readSavedThemeSelection({ getItem() { throw new Error('blocked'); } }), null);
  assert.equal(saveThemeSelection({ setItem() { throw new Error('blocked'); } }, saved), false);
  for (const value of ['bad json', '{"version":1}', JSON.stringify({ ...saved, version: 2 }), JSON.stringify({ ...saved, themeId: '../private' }), JSON.stringify({ ...saved, appearance: 'unknown' })]) {
    assert.equal(parseSavedThemeSelection(value), null);
  }
  assert.deepEqual(parseSavedThemeSelection(JSON.stringify(saved)), saved);
});

test('asset paths reject another entry, revision, traversal and encoded paths', () => {
  const prefix = `/theme-assets/research-journal/${revision}/source/`;
  assert.equal(isThemeAssetPath(prefix + 'eidova.css', descriptor.id, revision), true);
  for (const path of [prefix + '../secret', prefix + '%2e%2e/secret', prefix + 'a\\b', prefix + 'x.css?secret=1', prefix + 'x.css#fragment', prefix + '/x.css', 'https://external.test/a.css', descriptor.css.replace('research-journal', 'another-theme'), descriptor.css.replace(revision, 'b'.repeat(64))]) {
    assert.equal(isThemeAssetPath(path, descriptor.id, revision), false, path);
  }
});

test('only a complete selected revision and supported CSS adapter can activate', () => {
  assert.deepEqual(parseSiteTheme(descriptor), descriptor);
  assert.equal(parseSiteTheme({ ...descriptor, revision: 'short' }), null);
  assert.equal(parseSiteTheme({ ...descriptor, module: `/theme-assets/research-journal/${revision}/source/arbitrary.js` }), null);
  assert.equal(parseSiteTheme({ ...descriptor, fonts: ['https://external.test/font.woff2'] }), null);
  assert.equal(parseSiteTheme({ ...descriptor, layout: 'unsupported' }), null);
  assert.equal(parseSiteTheme(descriptor, 'different-id'), null);
});

test('selected pointer lookup reads one entry and rejects inherited or oversized descriptors', async () => {
  const originalFetch = globalThis.fetch;
  const requested: string[] = [];
  globalThis.fetch = async input => { requested.push(String(input)); return new Response(JSON.stringify({ id: descriptor.id, title: descriptor.title, revision, siteTheme: descriptor })); };
  try {
    assert.equal((await resolveSiteTheme(descriptor.id)).revision, revision);
    assert.deepEqual(requested, ['/theme-assets/research-journal/manifest.json']);
    globalThis.fetch = async () => new Response(JSON.stringify({ id: descriptor.id, title: descriptor.title, revision: null, siteTheme: null }));
    await assert.rejects(resolveSiteTheme(descriptor.id), /missing a compatible/);
    globalThis.fetch = async () => new Response('x'.repeat(48_001));
    await assert.rejects(resolveSiteTheme(descriptor.id), /could not be loaded/);
    globalThis.fetch = async () => new Response('<html>unavailable</html>');
    await assert.rejects(resolveSiteTheme(descriptor.id), /could not be read/);
  } finally { globalThis.fetch = originalFetch; }
});

test('descriptor headers must finish within twelve seconds and caller cancellation remains independent', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const originalFetch = globalThis.fetch;
  const caller = new AbortController();
  let requestSignal: AbortSignal | null | undefined;
  globalThis.fetch = async (_input, options) => new Promise<Response>((_resolve, reject) => {
    requestSignal = options?.signal;
    requestSignal?.addEventListener('abort', () => reject(requestSignal?.reason), { once: true });
  });
  let outcome: unknown;
  const lookup = resolveSiteTheme(descriptor.id, caller.signal).then(value => { outcome = value; }, error => { outcome = error; });
  try {
    context.mock.timers.tick(11_999);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(outcome, undefined, 'A request inside the unchanged12second budget remains pending');
    context.mock.timers.tick(1);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(requestSignal?.aborted, true, 'The descriptor request must be aborted at12seconds, before asset staging');
    await lookup;
    assert.match(String(outcome), /too long|timed out/i);
    assert.equal(caller.signal.aborted, false, 'The private deadline must not cancel future user selections');
  } finally {
    caller.abort(new DOMException('Test cleanup', 'AbortError'));
    await lookup;
    globalThis.fetch = originalFetch;
  }
});

test('a descriptor body that stalls after a small chunk shares the same deadline and releases its reader', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const originalFetch = globalThis.fetch;
  const caller = new AbortController();
  let cancelled = false;
  let bodyController: ReadableStreamDefaultController<Uint8Array>;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) { bodyController = controller; controller.enqueue(new TextEncoder().encode('{"id":"research-journal",')); },
    cancel() { cancelled = true; },
  });
  let releaseHeaders: (response: Response) => void;
  globalThis.fetch = async (_input, options) => {
    options?.signal?.addEventListener('abort', () => { if (!stream.locked) void stream.cancel(); }, { once: true });
    return new Promise<Response>(resolve => { releaseHeaders = resolve; });
  };
  let outcome: unknown;
  const lookup = resolveSiteTheme(descriptor.id, caller.signal).then(value => { outcome = value; }, error => { outcome = error; });
  try {
    context.mock.timers.tick(9_000);
    releaseHeaders!(new Response(stream));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(stream.locked, true, 'The actual resolver must be waiting inside reader.read');
    context.mock.timers.tick(3_000);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(cancelled, true, 'Deadline must cancel the active body reader rather than wait for its next chunk');
    await lookup;
    assert.match(String(outcome), /too long|timed out/i);
    assert.equal(stream.locked, false);
    assert.equal(caller.signal.aborted, false);
  } finally {
    caller.abort(new DOMException('Test cleanup', 'AbortError'));
    if (!cancelled) bodyController!.error(new DOMException('Test cleanup', 'AbortError'));
    await lookup;
    globalThis.fetch = originalFetch;
  }
});

test('aborted or failed CSS staging removes only staged resources; successful staging waits for all assets', async context => {
  context.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array([1])));
  const originalFace = globalThis.FontFace;
  globalThis.FontFace = class { async load() { return this; } } as unknown as typeof FontFace;
  context.after(() => { globalThis.FontFace = originalFace; });
  const originalDocument = globalThis.document;
  type FakeLink = { rel?: string; media?: string; onload?: (() => void) | null; onerror?: (() => void) | null; removed: boolean; dataset: Record<string, string>; remove: () => void };
  const links: FakeLink[] = [];
  globalThis.document = {
    createElement() { const link: FakeLink = { removed: false, dataset: {}, remove() { link.removed = true; } }; return link; },
    head: { append(link: FakeLink) { links.push(link); } },
  } as unknown as Document;
  try {
    const aborted = new AbortController();
    const first = stageThemeAssets(descriptor as Parameters<typeof stageThemeAssets>[0], aborted.signal);
    assert.equal(links[0].media, 'not all');
    aborted.abort();
    await assert.rejects(first, { name: 'AbortError' });
    assert.equal(links.every(link => link.removed), true);
    links.length = 0;
    const failed = stageThemeAssets(descriptor as Parameters<typeof stageThemeAssets>[0], new AbortController().signal);
    links[0].onerror?.();
    await assert.rejects(failed, /could not load/);
    assert.equal(links.every(link => link.removed), true);
    links.length = 0;
    const ready = stageThemeAssets(descriptor as Parameters<typeof stageThemeAssets>[0], new AbortController().signal);
    for (const link of links) link.onload?.();
    assert.equal(links[0].removed, false);
    const resources = await ready;
    assert.equal(links.every(link => !link.removed), true);
    commitThemeAssets(resources, () => { assert.equal(links[0].media, 'all', 'A loaded stylesheet must be usable before the selection commits'); });
    resources.dispose();
    assert.equal(links.every(link => link.removed), true);
  } finally { globalThis.document = originalDocument; }
});

test('retrying the same immutable stylesheet after a load error waits for fresh loaded assets', async context => {
  context.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array([1])));
  const originalFace = globalThis.FontFace;
  globalThis.FontFace = class { async load() { return this; } } as unknown as typeof FontFace;
  context.after(() => { globalThis.FontFace = originalFace; });
  const originalDocument = globalThis.document;
  type FakeLink = { href?: string; rel?: string; media?: string; onload?: (() => void) | null; onerror?: (() => void) | null; removed: boolean; dataset: Record<string, string>; remove: () => void };
  const links: FakeLink[] = [];
  globalThis.document = {
    createElement() { const link: FakeLink = { removed: false, dataset: {}, remove() { link.removed = true; } }; return link; },
    head: { append(link: FakeLink) { links.push(link); } },
  } as unknown as Document;
  let retryAssets: Awaited<ReturnType<typeof stageThemeAssets>> | undefined;
  try {
    const failed = stageThemeAssets(descriptor as Parameters<typeof stageThemeAssets>[0], new AbortController().signal);
    links[0].onerror?.();
    await assert.rejects(failed, /could not load/);
    const retry = stageThemeAssets(descriptor as Parameters<typeof stageThemeAssets>[0], new AbortController().signal);
    const retryLinks = links.filter(link => !link.removed);
    assert.equal(retryLinks[0].href, descriptor.css, 'Retry must retain the exact revision URL');
    assert.notEqual(retryLinks[0], links[0], 'A failed stylesheet element cannot be used as proof of a successful reload');
    for (const link of retryLinks) link.onload?.();
    assert.equal(retryLinks[0].media, 'not all');
    retryAssets = await retry;
    commitThemeAssets(retryAssets, () => assert.equal(retryLinks[0].media, 'all'));
    assert.equal(retryLinks.every(link => !link.removed), true, 'The ready bridge remains until the rendered replacement link has loaded');
    assert.equal(links.slice(0, 1).every(link => link.removed), true);
  } finally {
    retryAssets?.dispose();
    globalThis.document = originalDocument;
  }
});

test('caller cancellation releases a stalled descriptor body and late work cannot turn it into success', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const originalFetch = globalThis.fetch;
  let cancelled: unknown;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) { controller.enqueue(new TextEncoder().encode('{')); },
    cancel(reason) { cancelled = reason; },
  });
  globalThis.fetch = async () => new Response(stream);
  const caller = new AbortController();
  const reason = new DOMException('A newer selection replaced this request', 'AbortError');
  const lookup = resolveSiteTheme(descriptor.id, caller.signal);
  const result = assert.rejects(lookup, error => error === reason);
  try {
    await new Promise(resolve => setImmediate(resolve));
    caller.abort(reason);
    await result;
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(cancelled, reason);
    assert.equal(stream.locked, false);
    context.mock.timers.tick(12_000);
  } finally {
    caller.abort(reason);
    await result;
    globalThis.fetch = originalFetch;
  }
});

test('a refused history commit after successful loading disposes candidate assets without removing the active design', async context => {
  context.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array([1])));
  const originalFace = globalThis.FontFace;
  globalThis.FontFace = class { async load() { return this; } } as unknown as typeof FontFace;
  context.after(() => { globalThis.FontFace = originalFace; });
  const originalDocument = globalThis.document;
  type FakeLink = { rel?: string; media?: string; onload?: (() => void) | null; onerror?: (() => void) | null; removed: boolean; dataset: Record<string, string>; remove: () => void };
  const links: FakeLink[] = [];
  const currentLink: FakeLink = { rel: 'stylesheet', media: 'all', removed: false, dataset: { eidovaThemeAsset: 'current-ready-design' }, remove() { currentLink.removed = true; } };
  links.push(currentLink);
  globalThis.document = {
    createElement() { const link: FakeLink = { removed: false, dataset: {}, remove() { link.removed = true; } }; return link; },
    querySelectorAll() { return links; },
    head: { append(link: FakeLink) { links.push(link); } },
  } as unknown as Document;
  let resources: Awaited<ReturnType<typeof stageThemeAssets>> | undefined;
  try {
    const staged = stageThemeAssets(descriptor as Parameters<typeof stageThemeAssets>[0], new AbortController().signal);
    const candidateLinks = links.slice(1);
    for (const link of candidateLinks) link.onload?.();
    resources = await staged;
    assert.equal(candidateLinks[0].media, 'not all');
    const refusedHistory = new DOMException('History update refused', 'SecurityError');
    assert.throws(() => commitThemeAssets(resources!, () => { throw refusedHistory; }), error => error === refusedHistory);
    assert.equal(candidateLinks.every(link => link.removed), true, 'An uncommitted candidate must be disposed even after all resources loaded');
    assert.equal(currentLink.removed, false);
  } finally {
    resources?.dispose();
    globalThis.document = originalDocument;
  }
});
