import assert from 'node:assert/strict';
import test from 'node:test';
import { assertCatalogIdentity, checkNativeCatalogImports } from './native-catalog-guard.mjs';

function fixture(changes = {}) {
  return {
    'tsconfig.json': JSON.stringify({ compilerOptions: { module: 'ESNext', moduleResolution: 'Bundler', jsx: 'preserve', allowJs: true, resolveJsonModule: true, paths: { '@/*': ['./src/*'] } } }),
    'src/app/layout.tsx': "import './globals.css'; export default function Layout({children}) { return children; }",
    'src/app/globals.css': '@import "../shared.css";',
    'src/shared.css': 'body { color: black; }',
    'src/app/page.tsx': "import { getTheme } from '../lib/theme-catalog'; import { PageFrame } from '../migration/PageFrame'; export default function Page() { return <PageFrame theme={getTheme('one')} />; }",
    'src/lib/theme-catalog.ts': "import 'server-only'; import catalog from '../resource-catalog.json'; export const getTheme = id => catalog.entries.find(entry => entry.id === id);",
    'src/resource-catalog.json': '{"entries":[]}',
    'src/migration/PageFrame.tsx': "import { Frame } from '../site-theme'; export const PageFrame = Frame;",
    'src/site-theme/index.ts': "export { Frame } from './Frame';",
    'src/site-theme/Frame.tsx': "'use client'; import { resolveTheme } from './assets'; export const Frame = () => resolveTheme('one');",
    'src/site-theme/assets.ts': 'export const resolveTheme = id => fetch(`/theme-assets/${id}/manifest.json`);',
    ...changes,
  };
}

test('server getTheme metadata and selected client runtime stay on their actual sides without executing application code', () => {
  const graph = checkNativeCatalogImports({ sources: fixture({
    'src/lib/theme-catalog.ts': "import 'server-only'; import catalog from '../resource-catalog.json'; throw new Error('This server module must not execute'); export const getTheme = () => catalog;",
    'src/app/api/health/route.ts': 'export const GET = () => Response.json({status:"ok"});',
  }) });
  assert.deepEqual(graph.files.find(row => row.file === 'src/resource-catalog.json').scopes, ['server']);
  assert.deepEqual(graph.files.find(row => row.file === 'src/site-theme/assets.ts').scopes, ['client']);
  assert.ok(graph.roots.includes('src/app/api/health/route.ts'));
  assert.ok(graph.files.some(row => row.file === 'src/shared.css'));
});

test('indirect full catalog through client barrel, directory index, JS extension substitution and dynamic literal rejects', () => {
  const sources = fixture({
    'src/site-theme/Frame.tsx': "'use client'; import { start } from '@/nested'; export const Frame = start;",
    'src/nested/index.ts': "export { start } from './bridge.js';",
    'src/nested/bridge.ts': "export const start = () => import('../resource-catalog.json');",
  });
  assert.throws(() => checkNativeCatalogImports({ sources }), error => {
    assert.match(error.message, /Full catalog payload in client import closure/);
    for (const file of ['src/site-theme/Frame.tsx', 'src/nested/index.ts', 'src/nested/bridge.ts', 'src/resource-catalog.json']) assert.ok(error.message.includes(file));
    return true;
  });
});

test('a shared dependency first visited from the server is checked again when a client imports it', () => {
  const sources = fixture({
    'src/lib/theme-catalog.ts': "import 'server-only'; export { value as getTheme } from '../shared';",
    'src/shared.ts': "import all from './catalog-themes.json'; export const value = () => all;",
    'src/catalog-themes.json': '{}',
    'src/site-theme/assets.ts': "export { value as resolveTheme } from '../shared';",
  });
  assert.throws(() => checkNativeCatalogImports({ sources }), /Full catalog payload in client import closure/);
});

test('type-only imports, named type reexports and import types resolve without making server metadata client code', () => {
  const graph = checkNativeCatalogImports({ sources: fixture({
    'src/site-theme/Frame.tsx': "'use client'; import type { Record } from '../lib/theme-catalog'; export { type Record as ThemeRecord } from '../lib/theme-catalog'; export type Other = typeof import('../lib/theme-catalog'); export const Frame = () => null;",
  }) });
  assert.deepEqual(graph.files.find(row => row.file === 'src/resource-catalog.json').scopes, ['server', 'types']);
  assert.ok(graph.edges.some(edge => edge.from === 'src/site-theme/Frame.tsx' && edge.typeOnly));
});

test('server-only modules reject a runtime client import even when the catalog is not a static dependency', () => {
  assert.throws(() => checkNativeCatalogImports({ sources: fixture({
    'src/lib/theme-catalog.ts': "import 'server-only'; export const getTheme = () => null;",
    'src/site-theme/assets.ts': "export { getTheme as resolveTheme } from '../lib/theme-catalog';",
  }) }), /Client import crosses server-only boundary/);
});

test('missing nested runtime, type and CSS imports fail instead of passing an old-wrapper-only check', () => {
  for (const [file, content] of [
    ['src/site-theme/assets.ts', "export { missing } from './not-saved';"],
    ['src/site-theme/assets.ts', "import type { Missing } from './not-saved';"],
    ['src/shared.css', '@import url("./not-saved.css");'],
  ]) assert.throws(() => checkNativeCatalogImports({ sources: fixture({ [file]: content }) }), /missing local import.*not-saved/);
});

test('local CSS imports follow client descendants while comments and remote font imports are not local graph edges', () => {
  const sources = fixture({
    'src/site-theme/assets.ts': "import './client.css'; export const resolveTheme = () => null;",
    'src/site-theme/client.css': '/* @import "./absent.css"; */\n@import url("https://fonts.example.test/font.css");\n@import "../shared.css";',
  });
  const graph = checkNativeCatalogImports({ sources });
  assert.ok(graph.files.find(row => row.file === 'src/shared.css').scopes.includes('client'));
  sources['src/shared.css'] = '@import "./resource-catalog.json";';
  assert.throws(() => checkNativeCatalogImports({ sources }), /Full catalog payload in client import closure/);
});

test('unresolved computed dynamic imports and malformed source remain an explicit failed coverage boundary', () => {
  for (const content of ['export const load = name => import(name);', 'export const load = () => {']) {
    assert.throws(() => checkNativeCatalogImports({ sources: fixture({ 'src/site-theme/assets.ts': content }) }), /unanalyzed nonliteral module import|source syntax must parse/);
  }
});

test('palette source library isolation remains transitive even outside the native route graph', () => {
  const sources = fixture({
    'src/design-catalog.ts': "export { value } from './palette-helper';",
    'src/palette-helper.ts': "import library from './resource-catalog.json'; export const value = library;",
  });
  assert.throws(() => checkNativeCatalogImports({ sources }), /Shared palettes must not load the source library/);
});

test('generated wholesale metadata is forbidden only in an actual client runtime closure', () => {
  const sources = fixture({
    'public/theme-assets/index.json': '{"entries":[]}',
    'public/theme-assets/catalog/snapshot.json': '{"entries":[]}',
    'src/lib/theme-catalog.ts': "import 'server-only'; import data from '../../public/theme-assets/index.json'; export const getTheme = () => data;",
  });
  assert.doesNotThrow(() => checkNativeCatalogImports({ sources }));
  for (const file of ['index.json', 'catalog/snapshot.json']) {
    sources['src/site-theme/assets.ts'] = `export { default as resolveTheme } from '../../public/theme-assets/${file}';`;
    assert.throws(() => checkNativeCatalogImports({ sources }), /Full catalog payload in client import closure/);
  }
});

function catalogFixture() {
  const tokens = Object.fromEntries(['--background', '--foreground', '--primary', '--primary-foreground', '--radius', '--font-sans'].map(key => [key, 'retained']));
  const palettes = Object.fromEntries(Array.from({ length: 61 }, (_, index) => ['palette-' + index, { modes: { light: { tokens: { ...tokens } }, dark: { tokens: { ...tokens } } } }]));
  const entries = [
    ...Array.from({ length: 391 }, (_, index) => ({ id: 'website-' + index, category: index % 2 ? 'Website themes' : 'Draft website themes' })),
    ...Array.from({ length: 152 }, (_, index) => ({ id: 'package-' + index, kind: 'design-systems' })),
  ];
  const families = [{ representative: 'palette-0', variants: Object.keys(palettes).slice(1) }];
  const generated = { entries: [...entries.slice(0, 391).map(entry => ({ id: entry.id, classification: 'website' })), ...Object.keys(palettes).map(id => ({ id, classification: 'system' }))] };
  return { palettes, entries, families, generated };
}

test('452 canonical identities, 61 palettes and 152 source packages are separate preserved contracts', () => {
  assert.deepEqual(assertCatalogIdentity(catalogFixture()), { themes: 452, palettes: 61, sourcePackages: 152 });
  for (const mutate of [
    value => { value.families[0].variants.pop(); },
    value => { value.families[0].variants.push('palette-0'); },
    value => { delete value.palettes['palette-0'].modes.dark.tokens['--font-sans']; },
    value => { value.entries.pop(); },
    value => { value.entries[391].id = value.entries[392].id; },
    value => { value.entries[0].id = value.entries[1].id; },
    value => { value.generated.entries.pop(); },
    value => { value.generated.entries[0].id = 'replacement-identity'; },
    value => { value.generated.entries[0].classification = 'system'; },
  ]) {
    const value = catalogFixture();
    mutate(value);
    assert.throws(() => assertCatalogIdentity(value), assert.AssertionError);
  }
});
