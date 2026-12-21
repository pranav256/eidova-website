import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { stageThemeAssets, commitThemeAssets } from './assets';
import type { SiteTheme } from './types';

const theme: SiteTheme = { id: 'draft-folio-sheets', revision: 'a'.repeat(64), title: 'Folio', layout: 'editorial', status: 'original', css: '/theme.css', fonts: ['/same-font.woff2'] };
type Link = { rel: string; media: string; removed: boolean; dataset: Record<string, string>; onload?: (() => void) | null; onerror?: (() => void) | null; remove(): void };

function environment(context: TestContext) {
  const links: Link[] = [], signals: AbortSignal[] = [], requests: { href: unknown; cache?: RequestCache; credentials?: RequestCredentials }[] = [];
  let fail = true, decodeError = false, stall = false, bodyStall = false, decodeStall = false, status = 200;
  let finishDecode: (() => void) | undefined;
  context.mock.method(globalThis, 'fetch', async (href: unknown, options?: RequestInit) => {
    requests.push({ href, cache: options?.cache, credentials: options?.credentials }); signals.push(options!.signal!);
    if (stall) return new Promise<Response>(() => {});
    if (fail) throw new TypeError('Injected network failure');
    if (bodyStall) return { ok: true, arrayBuffer: () => new Promise<ArrayBuffer>(() => {}) } as Response;
    return new Response(new Uint8Array([119, 79, 70, 50]), { status });
  });
  const originalDocument = globalThis.document, originalFace = globalThis.FontFace;
  globalThis.document = {
    createElement: () => ({ dataset: {}, removed: false, remove() { this.removed = true; } }),
    head: { append(link: Link) { links.push(link); if (link.rel === 'preload') queueMicrotask(() => link.onerror?.()); } },
  } as unknown as Document;
  globalThis.FontFace = class {
    constructor(_family: string, public bytes: ArrayBuffer) { assert.equal(bytes.byteLength, 4); }
    async load() { if (decodeError) throw new Error('Invalid font bytes'); if (decodeStall) await new Promise<void>(resolve => { finishDecode = resolve; }); return this; }
  } as unknown as typeof FontFace;
  context.after(() => { globalThis.document = originalDocument; globalThis.FontFace = originalFace; });
  return { links, signals, requests, recover() { fail = false; }, invalid() { fail = false; decodeError = true; }, stall() { stall = true; }, bodyStall() { fail = false; bodyStall = true; }, decodeStall() { fail = false; decodeStall = true; }, finishDecode() { finishDecode?.(); }, httpError() { fail = false; status = 503; } };
}

test('retry validates fresh bytes at unchanged URL even when same-URL preload elements remain poisoned', async context => {
  const env = environment(context);
  const initial = stageThemeAssets(theme, new AbortController().signal);
  env.links[0].onload?.(); await assert.rejects(initial, /could not load/);
  assert.ok(env.links.every(link => link.removed));
  env.recover();
  const retry = stageThemeAssets(theme, new AbortController().signal);
  env.links.at(-2)!.onload?.(); const assets = await retry;
  assert.equal(env.requests.length, 2);
  assert.ok(env.requests.every(request => request.href === theme.fonts![0] && request.cache === 'reload' && request.credentials === 'omit'));
  assert.equal(env.links.filter(link => link.rel === 'stylesheet').length, 2);
  assert.equal(env.links.filter(link => link.rel === 'preload').length, 2);
  assert.equal(env.links.at(-2)!.media, 'not all');
  assets.activate(); assert.equal(env.links.at(-2)!.media, 'all'); assets.dispose();
  assert.ok(env.links.every(link => link.removed));
});

test('invalid decoded bytes reject and remove staged CSS without activating it', async context => {
  const env = environment(context); env.invalid();
  const pending = stageThemeAssets(theme, new AbortController().signal); env.links[0].onload?.();
  await assert.rejects(pending, /could not load/);
  assert.equal(env.links[0].media, 'not all'); assert.equal(env.links[0].removed, true);
});

test('caller abort and 12s deadline cancel pending fetch and release staged CSS', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const env = environment(context); env.stall();
  const caller = new AbortController(); const cancelled = stageThemeAssets(theme, caller.signal);
  await new Promise(resolve => setImmediate(resolve));
  const rejected = assert.rejects(cancelled, { name: 'AbortError' }); caller.abort(); await rejected;
  assert.equal(env.signals[0].aborted, true); assert.equal(env.links[0].removed, true);
  const pending = stageThemeAssets(theme, new AbortController().signal); const timedOut = assert.rejects(pending, /too long/);
  context.mock.timers.tick(12_000); await timedOut;
  assert.ok(env.signals.every(signal => signal.aborted)); assert.ok(env.links.every(link => link.removed));
});

test('HTTP failure disposes uncommitted CSS and reports resource failure', async context => {
  const env = environment(context); env.httpError();
  const pending = stageThemeAssets(theme, new AbortController().signal);
  await assert.rejects(pending, /styles or fonts could not load/);
  assert.equal(env.links[0].removed, true); assert.equal(env.links[0].media, 'not all');
});

test('stalled response body shares the staging deadline', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const env = environment(context); env.bodyStall();
  const pending = stageThemeAssets(theme, new AbortController().signal);
  const rejected = assert.rejects(pending, /too long/);
  await new Promise(resolve => setImmediate(resolve));
  context.mock.timers.tick(12_000); await rejected;
  assert.equal(env.signals[0].aborted, true); assert.equal(env.links[0].removed, true);
});

test('late font decode cannot activate a cancelled candidate', async context => {
  const env = environment(context); env.decodeStall();
  const caller = new AbortController(), pending = stageThemeAssets(theme, caller.signal);
  env.links[0].onload?.();
  await new Promise(resolve => setImmediate(resolve));
  const rejected = assert.rejects(pending, { name: 'AbortError' }); caller.abort(); await rejected;
  env.finishDecode(); await new Promise(resolve => setImmediate(resolve));
  assert.equal(env.links[0].removed, true); assert.equal(env.links[0].media, 'not all');
});

const turn = () => new Promise(resolve => setImmediate(resolve));
function env(t: TestContext) {
  const links: any[] = [], calls: any[] = [], fetches: any[] = [];
  let urlFailure = false, byteFailure = false, httpFailure = false, stalled = false, fetchStalled = false;
  let release: (() => void) | undefined;
  const previous = { document: globalThis.document, FontFace: globalThis.FontFace };
  globalThis.document = { createElement: () => ({ dataset: {}, removed: false, remove() { this.removed = true; } }), head: { append(link: any) { links.push(link); } } } as unknown as Document;
  globalThis.FontFace = class {
    constructor(public family: string, public source: string | ArrayBuffer) { calls.push(this); }
    async load() {
      if (typeof this.source === 'string' && stalled) await new Promise<void>(r => { release = r; });
      if (typeof this.source === 'string' && urlFailure || typeof this.source !== 'string' && byteFailure) throw Error('decode');
      return this;
    }
  } as unknown as typeof FontFace;
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    fetches.push({ url, options });
    if (fetchStalled) return new Promise<Response>(() => {});
    return new Response(new Uint8Array([119, 79, 70, 50]), { status: httpFailure ? 503 : 200 });
  });
  t.after(() => Object.assign(globalThis, previous));
  return { links, calls, fetches, urlFail() { urlFailure = true; }, bytesFail() { byteFailure = true; }, httpFail() { httpFailure = true; }, fetchStall() { fetchStalled = true; }, recover() { urlFailure = byteFailure = httpFailure = false; }, stall() { stalled = true; }, release() { release?.(); } };
}
test('normal font request uses anonymous preload plus URL decode, no fresh-byte fetch, and atomic CSS commit', async t => {
  const e = env(t); let committed = false;
  const pending = stageThemeAssets(theme, new AbortController().signal);
  const [css, font] = e.links;
  assert.equal(css.media, 'not all'); assert.equal(font.rel, 'preload'); assert.equal(font.as, 'font'); assert.equal(font.crossOrigin, 'anonymous');
  font.onload(); await turn(); assert.equal(e.calls.length, 1); assert.equal(e.fetches.length, 0);
  assert.equal(e.calls[0].source, `url(${JSON.stringify(theme.fonts![0])})`); assert.equal(css.media, 'not all');
  css.onload(); const assets = await pending;
  commitThemeAssets(assets, () => { assert.equal(css.media, 'all'); committed = true; }); assert.ok(committed);
  assets.dispose(); assert.ok(e.links.every(l => l.removed));
});
test('URL decode failure recovers with fresh decoded bytes; failed bytes reject and same-URL retry succeeds', async t => {
  const e = env(t); e.urlFail(); e.bytesFail();
  const first = stageThemeAssets(theme, new AbortController().signal); const rejected = assert.rejects(first, /could not load/);
  e.links[0].onload(); e.links[1].onload(); await rejected;
  assert.ok(e.links.every(l => l.removed)); assert.equal(e.links[0].media, 'not all');
  assert.equal(e.fetches[0].options.cache, 'reload'); assert.equal(e.fetches[0].options.credentials, 'omit'); assert.ok(e.calls[1].source instanceof ArrayBuffer);
  e.recover(); const second = stageThemeAssets(theme, new AbortController().signal);
  e.links[2].onload(); e.links[3].onerror(); const assets = await second;
  assert.equal(e.fetches.length, 2); assert.equal(e.links[2].media, 'not all'); assets.activate(); assert.equal(e.links[2].media, 'all'); assets.dispose();
});
test('preload error and HTTP failure reject without activation', async t => {
  const e = env(t); e.httpFail(); const pending = stageThemeAssets(theme, new AbortController().signal);
  const rejected = assert.rejects(pending, /could not load/); e.links[1].onerror(); await rejected;
  assert.equal(e.links[0].media, 'not all'); assert.ok(e.links.every(l => l.removed));
});
test('abort during URL decode rejects and late completion cannot activate or start recovery', async t => {
  const e = env(t); e.stall(); e.urlFail(); const caller = new AbortController();
  const pending = stageThemeAssets(theme, caller.signal); e.links[0].onload(); e.links[1].onload();
  const rejected = assert.rejects(pending, { name: 'AbortError' }); caller.abort(); await rejected; e.release(); await turn();
  assert.equal(e.fetches.length, 0); assert.equal(e.links[0].media, 'not all'); assert.ok(e.links.every(l => l.removed));
});
test('12second deadline includes URL decode; late success cannot commit', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const e = env(t); e.stall();
  const pending = stageThemeAssets(theme, new AbortController().signal); e.links[0].onload(); e.links[1].onload();
  const rejected = assert.rejects(pending, /too long/); t.mock.timers.tick(12000); await rejected; e.release(); await turn();
  assert.equal(e.links[0].media, 'not all'); assert.ok(e.links.every(l => l.removed));
});
test('commit failure disposes candidate and surfaces original failure', async t => {
  const e = env(t); const pending = stageThemeAssets(theme, new AbortController().signal); e.links[0].onload(); e.links[1].onload();
  const assets = await pending; assert.throws(() => commitThemeAssets(assets, () => { throw Error('commit-failed'); }), /commit-failed/);
  assert.ok(e.links.every(l => l.removed));
});
test('recovery fetch receives cancellation and shared deadline without swallowing real failures', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const e = env(t); e.fetchStall();
  const caller = new AbortController(); const first = stageThemeAssets(theme, caller.signal);
  e.links[1].onerror(); const rejected = assert.rejects(first, { name: 'AbortError' }); caller.abort(); await rejected;
  assert.equal(e.fetches[0].options.signal.aborted, true);
  const second = stageThemeAssets(theme, new AbortController().signal); e.links[3].onerror();
  const timeout = assert.rejects(second, /too long/); t.mock.timers.tick(12000); await timeout;
  assert.equal(e.fetches[1].options.signal.aborted, true); assert.ok(e.links.every(l => l.removed));
});
