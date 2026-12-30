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
    '../lib/theme-selection': { defaultThemeId: 'eidova-default' },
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


test('animation preferences restore, persist, survive denied storage and synchronize across tabs', async () => {
  const source = await readFile(new URL('./SiteThemeProvider.tsx', import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const initial = { id: 'eidova-default' };
  const states: unknown[] = [], effects: (() => (() => void))[] = [];
  const listeners = new Map<string, (event: { key: string | null }) => void>();
  let cursor = 0, mounting = true, stored: string | null = 'reduce', denied = false;
  const storage = {
    getItem(key: string) { assert.equal(key, 'eidova.motion.v1'); if (denied) throw new Error('Denied'); return stored; },
    setItem(key: string, value: string) { assert.equal(key, 'eidova.motion.v1'); if (denied) throw new Error('Denied'); stored = value; },
  };
  const jsx = (type: unknown, props: unknown) => ({ type, props });
  const modules: Record<string, unknown> = {
    react: {
      createContext: () => ({ Provider: 'provider' }), useContext: () => undefined,
      useRef: (current: unknown) => ({ current }),
      useEffect(effect: () => (() => void), dependencies: unknown[]) { if (mounting && !dependencies.length) effects.push(effect); },
      useState(initial: unknown) {
        const index = cursor++;
        if (mounting) states[index] = initial;
        return [states[index], (next: unknown) => { states[index] = typeof next === 'function' ? next(states[index]) : next; }];
      },
    },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    '../lib/theme-selection': {
      defaultThemeId: initial.id, defaultAppearance: 'dark', themeSelectionKey: 'theme',
      readSavedThemeSelection: () => null,
      parseThemeSelection: () => ({ themeId: null, appearance: 'dark' }),
    },
    './types': { defaultSiteTheme: initial }, './font-preloads': {}, './assets': {}, './site-theme.css': {},
  };
  type Value = { motion: string; error: string | null; setMotion: (next: 'system' | 'reduce') => void };
  const exports: { SiteThemeProvider?: (props: unknown) => { props: { value: Value } } } = {};
  const window = { localStorage: storage, location: { search: '' },
    addEventListener(name: string, callback: (event: { key: string | null }) => void) { listeners.set(name, callback); },
    removeEventListener(name: string) { listeners.delete(name); },
  };
  new Function('require', 'exports', 'window', compiled)((id: string) => { assert.ok(id in modules, 'Unexpected dependency ' + id); return modules[id]; }, exports, window);
  const render = () => { cursor = 0; return exports.SiteThemeProvider!({ initialTheme: initial, initialAppearance: 'dark', children: null }).props.value; };
  let value = render();
  assert.equal(value.motion, 'system', 'Server and initial hydration use a stable default');
  mounting = false;
  const cleanup = effects.map(effect => effect());
  value = render();
  assert.equal(value.motion, 'reduce');
  value.setMotion('system');
  assert.equal(stored, 'system');
  assert.equal(render().motion, 'system');
  denied = true;
  value.setMotion('reduce');
  assert.equal(render().motion, 'reduce');
  assert.match(render().error!, /could not remember your animation setting/);
  listeners.get('storage')!({ key: 'eidova.motion.v1' });
  assert.equal(render().motion, 'reduce', 'Unreadable storage must preserve the current visit');
  denied = false;
  value.setMotion('system');
  assert.equal(render().error, null);
  stored = 'reduce';
  listeners.get('storage')!({ key: 'eidova.motion.v1' });
  assert.equal(render().motion, 'reduce');
  stored = 'invalid';
  listeners.get('storage')!({ key: 'eidova.motion.v1' });
  assert.equal(render().motion, 'system');
  stored = 'reduce';
  listeners.get('storage')!({ key: null });
  assert.equal(render().motion, 'reduce');
  stored = null;
  listeners.get('storage')!({ key: null });
  assert.equal(render().motion, 'system');
  cleanup.forEach(dispose => dispose());
  assert.equal(listeners.size, 0);
});
