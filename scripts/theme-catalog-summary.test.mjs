import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const indexPath = resolve(root, 'public/theme-assets/index.json');
const plain = value => JSON.parse(JSON.stringify(value));

function fixture() {
  const cache = new Map();
  const reads = [];
  const state = { index: undefined, version: 1, blocked: new Set(), overrides: new Map() };
  const disk = {
    ...fs,
    statSync(file) {
      if (resolve(file) !== indexPath || state.index === undefined) return fs.statSync(file);
      if (state.index === null) throw Object.assign(new Error('Missing fixture index'), { code: 'ENOENT' });
      return { mtimeMs: state.version, size: Buffer.byteLength(state.index) };
    },
    readFileSync(file, ...args) {
      const path = resolve(file);
      reads.push(path);
      if (state.blocked.has(path)) throw new Error('Blocked fixture detail');
      if (state.overrides.has(path)) return state.overrides.get(path);
      return path === indexPath && state.index !== undefined ? state.index : fs.readFileSync(file, ...args);
    },
  };
  function load(file) {
    if (cache.has(file)) return cache.get(file);
    const exports = {};
    cache.set(file, exports);
    const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    new Script(compiled, { filename: file }).runInNewContext({
      exports, URL, URLSearchParams, TextDecoder, process: { cwd: () => root },
      require(name) {
        if (name === 'server-only') return {};
        if (name === 'node:fs') return disk;
        if (!name.startsWith('.')) return require(name);
        const path = resolve(dirname(file), name);
        return path.endsWith('.json') ? { default: JSON.parse(fs.readFileSync(path, 'utf8')) } : load(path + '.ts');
      },
    });
    return exports;
  }
  return { ...load(resolve(root, 'src/lib/theme-catalog.ts')), ...load(resolve(root, 'src/home-themes.ts')), reads, state };
}

test('summary lookups preserve featured output without source-detail reads', t => {
  const { getTheme, getThemeSummary, getFeaturedThemes, reads } = fixture();
  getThemeSummary('recent-i50sj5g');
  reads.length = 0;
  const details = new Map();
  const baseline = getFeaturedThemes(id => { const theme = getTheme(id); details.set(id, theme); return theme; });
  const detailReads = reads.length;
  const detailBytes = reads.reduce((total, path) => total + fs.statSync(path).size, 0);
  reads.length = 0;
  assert.deepEqual(plain(getFeaturedThemes(getThemeSummary)), plain(baseline));
  const selection = theme => ({
    id: theme.id, category: theme.category, title: theme.title, description: theme.description,
    previewHref: theme.previewHref, sourceHref: theme.sourceHref,
    adapterAvailable: theme.implementation.adapterAvailable, rendered: theme.implementation.rendered,
  });
  for (const [id, detail] of details) assert.deepEqual(plain(selection(getThemeSummary(id))), plain(selection(detail)));
  assert.equal(reads.length, 0);
  assert.equal(detailReads, 10);
  assert.equal(getThemeSummary('unknown-theme'), undefined);
  t.diagnostic(JSON.stringify({ detailReads, summaryReads: 0, detailBytes }));
});

test('summaries refresh with the index and full details keep validation', () => {
  const { getTheme, getThemeSummary, getFeaturedThemes, reads, state } = fixture();
  const id = 'recent-i50sj5g';
  const original = getTheme(id);
  const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  const entry = index.entries.find(theme => theme.id === id);
  entry.title += ' refreshed';
  state.index = JSON.stringify(index);
  assert.equal(getThemeSummary(id).title, entry.title);
  const manifest = resolve(root, 'public' + original.manifestHref);
  const guide = resolve(root, 'public' + original.designGuideHref);
  state.blocked.add(manifest);
  reads.length = 0;
  assert.ok(getFeaturedThemes(getThemeSummary).length);
  assert.equal(reads.length, 0);
  assert.throws(() => getTheme(id), /Blocked fixture detail/);
  state.blocked.clear();
  state.overrides.set(manifest, '{}');
  assert.throws(() => getTheme(id), /Source manifest does not match/);
  state.overrides.clear();
  state.overrides.set(guide, Buffer.from('broken guide'));
  assert.throws(() => getTheme(id), /Design guide bytes do not match/);
  state.overrides.clear();
  state.index = null;
  assert.deepEqual(plain(getThemeSummary(id)), plain(getTheme(id)));
  state.index = '{}';
  assert.throws(() => getThemeSummary(id), /Invalid generated theme catalog/);
});
