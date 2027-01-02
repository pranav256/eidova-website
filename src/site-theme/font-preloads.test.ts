import assert from 'node:assert/strict';
import test from 'node:test';
import { themeFontPreloads } from './font-preloads';
import { stageThemeAssets } from './assets';
import type { SiteTheme } from './types';

const id = 'draft-beam-wayfinding';
const revision = '7c71c82ec4795e093f268ea7299c580dfbb15f83e930c8f5cc2607f557d4f6bb';
const prefix = `/theme-assets/${id}/${revision}/source/`;
const fonts = ['400', '500', '600'].map(weight => `${prefix}assets/inter-latin-${weight}-normal.woff2`);
const theme: SiteTheme = { id, revision, title: 'Beam', layout: 'studio', css: `${prefix}artulo.css`, fonts, status: 'original' };
type Link = { href: string; rel: string; media: string; dataset: Record<string, string>; removed: boolean; onload?: (() => void) | null; onerror?: (() => void) | null; remove(): void };

test('only reviewed revisions and already loaded matching normal weights omit package preloads', () => {
  const original = globalThis.document;
  try {
    globalThis.document = { fonts: [
      { family: 'Inter', weight: '400', style: 'normal', status: 'loaded' },
      { family: 'Inter', weight: '500', style: 'normal', status: 'loading' },
      { family: 'Inter', weight: '600', style: 'italic', status: 'loaded' },
    ] } as unknown as Document;
    assert.deepEqual(themeFontPreloads(theme), fonts.slice(1));
    const deepSec = { id: 'draft-deepsec-lab', revision: 'ec4134518d1b31792bf22b8db6d4d9dc77d660a5888633d649d69c80976dc176' };
    const deepFonts = fonts.map(path => path.replace(`${id}/${revision}`, `${deepSec.id}/${deepSec.revision}`));
    assert.deepEqual(themeFontPreloads({ ...theme, ...deepSec, fonts: deepFonts }), deepFonts.slice(1));
    const oldRevision = '68b8f90a2ecf37c162f67f86eceb783e2b64f2b40799bcfed492be42fe81891f';
    const oldFonts = fonts.map(path => path.replace(revision, oldRevision));
    assert.deepEqual(themeFontPreloads({ ...theme, revision: oldRevision, fonts: oldFonts }), oldFonts);
    assert.deepEqual(themeFontPreloads({ ...theme, revision: 'a'.repeat(64) }), fonts);
    assert.deepEqual(themeFontPreloads({ ...theme, id: 'unknown-family' }), fonts);
    const custom = `${prefix}assets/custom.woff2`;
    assert.deepEqual(themeFontPreloads({ ...theme, fonts: [custom, custom, ...fonts] }), [custom, ...fonts.slice(1)]);
    globalThis.document = {} as Document;
    assert.deepEqual(themeFontPreloads(theme), fonts);
  } finally { globalThis.document = original; }
});

test('repeated selections retain required faces, release staged nodes, recover errors and handle cancellation', async context => {
  let failFont = true;
  context.mock.method(globalThis, 'fetch', async () => { if (failFont) throw new Error('Font unavailable'); return new Response(new Uint8Array([1])); });
  const originalFace = globalThis.FontFace;
  globalThis.FontFace = class { async load() { return this; } } as unknown as typeof FontFace;
  context.after(() => { globalThis.FontFace = originalFace; });
  const original = globalThis.document;
  const links: Link[] = [];
  const faces = ['400', '500', '600'].map(weight => ({ family: 'Inter', weight, style: 'normal', status: 'loaded' }));
  globalThis.document = {
    fonts: faces,
    createElement() { return { dataset: {}, removed: false, remove() { this.removed = true; } }; },
    head: { append(link: Link) { links.push(link); } },
  } as unknown as Document;
  try {
    for (let i = 0; i < 4; i++) {
      const start = links.length;
      const ready = stageThemeAssets(theme, new AbortController().signal);
      assert.equal(links.length - start, 1, 'A reviewed selection with loaded faces stages CSS only');
      links[start].onload?.();
      const bridge = await ready;
      bridge.activate();assert.equal(links[start].media, 'all');
      bridge.dispose();assert.equal(links[start].removed, true);
      assert.deepEqual(faces.map(face => face.status), ['loaded', 'loaded', 'loaded']);
    }
    const unknown = { ...theme, id: 'unknown-theme', fonts: [fonts[0], fonts[0]] };
    const start = links.length;
    const failure = stageThemeAssets(unknown, new AbortController().signal);
    assert.equal(links.length - start, 2, 'Unknown fonts stage one deduplicated anonymous preload beside CSS');
    links[start + 1].onerror?.();
    await assert.rejects(failure, /could not load/);
    assert(links.slice(start).every(link => link.removed));
    failFont = false;
    const retryStart = links.length;
    const retry = stageThemeAssets(unknown, new AbortController().signal);
    links[retryStart].onload?.();
    links[retryStart + 1].onload?.();
    const retryBridge = await retry;retryBridge.dispose();
    const caller = new AbortController();
    const aborted = stageThemeAssets(theme, caller.signal);caller.abort();
    await assert.rejects(aborted, { name: 'AbortError' });
    assert(links.every(link => link.removed));
  } finally { globalThis.document = original; }
});

test('an unloaded required face still times out and cleans up without affecting the active fonts', async context => {
  context.mock.method(globalThis, 'fetch', async () => new Promise<Response>(() => {}));
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const original = globalThis.document;
  const links: Link[] = [];
  globalThis.document = {
    fonts: [],
    createElement() { return { dataset: {}, removed: false, remove() { this.removed = true; } }; },
    head: { append(link: Link) { links.push(link); } },
  } as unknown as Document;
  try {
    const pending = stageThemeAssets(theme, new AbortController().signal);
    const rejected = assert.rejects(pending, /too long/);
    assert.equal(links.length, 4);
    links[0].onload?.();
    context.mock.timers.tick(12_000);
    await rejected;
    assert(links.every(link => link.removed && link.onload === null && link.onerror === null));
  } finally { globalThis.document = original; }
});
