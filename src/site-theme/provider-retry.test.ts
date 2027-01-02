import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

test('validated retry clears candidate preloads only after commit while initial preloads survive failure', async () => {
  const source = await readFile(new URL('./SiteThemeProvider.tsx', import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const initial = { id: 'old-design', css: '/old.css', fonts: ['/old.woff2'] };
  const candidate = { id: 'retry-design', css: '/new.css', fonts: ['/unchanged-poisoned.woff2'] };
  const states: { initial: unknown; writes: unknown[] }[] = [], effects: string[] = [];
  let fail = true;
  const assets = { activate() { effects.push('activate'); }, dispose() { effects.push('dispose'); } };
  const jsx = (type: unknown, props: Record<string, unknown>) => ({ type, props });
  const modules: Record<string, unknown> = {
    react: {
      createContext: () => ({ Provider: 'provider' }), useContext: () => undefined, useEffect: () => {},
      useRef: (current: unknown) => ({ current }),
      useState(value: unknown) { const state = { initial: value, writes: [] as unknown[] }; states.push(state); return [value, (next: unknown) => state.writes.push(next)]; },
    },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    '../lib/theme-selection': { defaultThemeId: 'artulo-default' },
    './types': { defaultSiteTheme: initial },
    './font-preloads': { themeFontPreloads: () => candidate.fonts },
    './assets': {
      parseSiteTheme: (value: unknown) => value,
      async stageThemeAssets() { effects.push('validate'); if (fail) throw new Error('Failed font preload'); return assets; },
      commitThemeAssets(staged: typeof assets, commit: () => void) { staged.activate(); commit(); effects.push('commit'); },
    },
    './site-theme.css': {},
  };
  const exports: Record<string, (props: unknown) => { props: { value: { applyTheme: (theme: unknown, options: unknown) => Promise<boolean> }; children: unknown[] } }> = {};
  new Function('require', 'exports', compiled)((id: string) => { assert.ok(id in modules, `Unexpected dependency ${id}`); return modules[id]; }, exports);
  const tree = exports.SiteThemeProvider({ initialTheme: initial, initialAppearance: 'dark', children: null });
  assert.deepEqual(states[1].initial, initial.fonts);
  const options = { history: 'none', persist: false };
  assert.equal(await tree.props.value.applyTheme(candidate, options), false);
  assert.deepEqual(states[1].writes, [], 'Failed staging must retain the current document preloads');
  assert.deepEqual(states[0].writes, [], 'Failed staging must retain the active CSS/theme');
  fail = false;
  assert.equal(await tree.props.value.applyTheme(candidate, options), true);
  assert.deepEqual(effects, ['validate', 'validate', 'activate', 'commit']);
  assert.deepEqual(states[0].writes, [candidate]);
  assert.deepEqual(states[1].writes, [[]], 'Successful decoded-byte staging must not hand the poisoned URL back to a preload element');
});
