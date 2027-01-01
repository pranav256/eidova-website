import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { Script } from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const root = new URL('../src/', import.meta.url);
const element = (type, props) => typeof type === 'function' ? type(props) : { type, props };
let active = { theme: { id: 'artistic' }, appearance: 'dark' };
let catalog;
let theme;
const cache = new Map();

function load(relative) {
  const path = fileURLToPath(new URL(relative, root));
  if (cache.has(path)) return cache.get(path);
  const exports = {};
  const compiled = ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Script(compiled, { filename: path }).runInNewContext({
    exports, URL, URLSearchParams,
    require(name) {
      if (name === 'react/jsx-runtime') return { jsx: element, jsxs: element, Fragment: 'fragment' };
      if (name.endsWith('.css')) return { default: {} };
      if (name.endsWith('.json')) return { default: JSON.parse(readFileSync(resolve(dirname(path), name), 'utf8')) };
      if (name.includes('/components/ui/')) return { Button: props => element('button', props), Input: props => element('input', props) };
      if (name.endsWith('SiteThemeProvider')) return { useSiteTheme: () => active };
      if (name.endsWith('/site-theme')) return { ApplyThemeButton: props => element('button', props) };
      if (name.endsWith('/migration/PageFrame')) return { PageFrame: props => element('frame', props) };
      if (name.endsWith('/migration/NativeFilterForm.client')) return { NativeFilterForm: props => element('form', props) };
      if (name.endsWith('/migration/metadata')) return { contentMetadata: (_title, _description, canonical) => ({ alternates: { canonical } }) };
      if (name.endsWith('/lib/theme-catalog')) return {
        ...load('catalog/model.ts'), getTheme: () => theme, getThemeSummary: () => theme, getThemeIds: () => [theme.id], getThemeCatalog: () => catalog,
        themeMetadataTitle: record => `${record.title} website theme`,
      };
      if (name === 'next/navigation') return { notFound() { throw new Error('not found'); } };
      if (!name.startsWith('.')) return require(name);
      const target = resolve(dirname(path), name);
      return load(pathToFileURL(target + (existsSync(target + '.tsx') ? '.tsx' : '.ts')).href);
    },
  });
  cache.set(path, exports);
  return exports;
}

function nodes(tree) {
  if (!tree || typeof tree !== 'object') return [];
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  return [tree, ...Object.values(tree.props ?? {}).flatMap(nodes)];
}

const searchParams = { theme: 'artistic', mode: 'dark' };
const model = load('catalog/model.ts');
const content = load('catalog/CatalogContent.tsx');
const selection = load('lib/theme-selection.ts');

function fixture() {
  active = { theme: { id: 'artistic' }, appearance: 'dark' };
  theme = {
    id: 'example', title: 'Example', description: 'An example', kind: 'website', category: 'Editorial',
    implementation: { status: 'pending', screenshots: [{ url: '/shot.png', alt: 'Example' }] },
    sourceHref: '/themes/example/source', previewHref: '/playground?theme=example',
    sourceUri: 'theme://example', design: { summary: 'Example', composition: [], typography: [], palette: [], materials: [], useCases: [], adaptation: [] },
    provenance: { license: 'MIT', references: [{ label: 'Retained source', href: '/resources?resource=example&resource-kind=websites' }] },
  };
  catalog = {
    filters: { query: 'book', category: 'Editorial', page: 2 },
    items: [theme], total: 60, totalCatalog: 452, first: 25, last: 48, pageCount: 3,
    categories: ['Editorial'],
  };
}

test('server catalog links and native GET fields preserve appearance with search and pagination', () => {
  fixture();
  const rendered = nodes(content.CatalogResults({ catalog, searchParams }));
  const links = rendered.filter(node => node.type === 'a');
  for (const link of links) {
    const url = new URL(link.props.href, 'https://eidova.test');
    assert.equal(url.searchParams.get('theme'), 'artistic', link.props.href);
    assert.equal(url.searchParams.get('mode'), 'dark', link.props.href);
  }
  const next = new URL(links.find(link => link.props.rel === 'next').props.href, 'https://eidova.test');
  assert.equal(next.searchParams.get('page'), '3');
  assert.equal(next.searchParams.get('q'), 'book');
  assert.equal(next.searchParams.has('kind'), false);
  assert.ok(!rendered.some(node => node.props.name === 'kind'));
  assert.equal(next.searchParams.get('category'), 'Editorial');
  const fields = rendered.filter(node => node.type === 'input' && node.props.type === 'hidden');
  assert.deepEqual(Object.fromEntries(fields.map(node => [node.props.name, node.props.value])), searchParams);
});

test('navigation helper preserves target choices, fragments and clean default URLs without touching assets', () => {
  const href = selection.themeNavigationHref('/docs?theme=cosmic#setup', searchParams);
  assert.equal(href, '/docs?theme=cosmic&mode=dark#setup');
  assert.equal(selection.canonicalContentHref(href), '/docs');
  assert.equal(selection.themeNavigationHref('/themes?page=2&q=book', {}), '/themes?page=2&q=book');
  for (const href of ['#source', '/theme-assets/example/revision/source/index.html', '/AGENTS.md', 'https://external.test/docs', '/api/resource/file?path=README.md']) {
    assert.equal(selection.themeNavigationHref(href, searchParams), href);
  }
});

test('server detail navigation carries appearance but raw source and download URLs stay exact', () => {
  fixture();
  theme.downloadHref = '/theme-assets/example/revision/source.zip';
  const rendered = nodes([
    content.ThemeIntro({ theme, searchParams }),
    content.ThemeDesign({ theme, searchParams }),
    content.ThemeUsage({ theme, searchParams }),
  ]);
  for (const node of rendered.filter(node => node.type === 'a')) {
    const url = new URL(node.props.href, 'https://eidova.test');
    if (url.pathname.startsWith('/theme-assets/')) assert.equal(node.props.href, theme.downloadHref);
    else {
      assert.equal(url.searchParams.get('mode'), 'dark', node.props.href);
      assert.equal(url.searchParams.get('theme'), url.pathname === '/playground' ? 'example' : 'artistic', node.props.href);
    }
  }
});

test('in-place switches and reset update inherited links and search fields instead of replaying stale server choices', () => {
  fixture();
  const navigation = load('site-theme/ThemeNavigation.tsx');
  active = { theme: { id: 'cosmic' }, appearance: 'light' };
  assert.equal(navigation.ThemeNavigationLink({ href: '/docs#setup', searchParams }).props.href, '/docs?theme=cosmic&mode=light#setup');
  active = { theme: { id: 'eidova-default' }, appearance: 'system' };
  assert.equal(navigation.ThemeNavigationLink({ href: '/themes', searchParams }).props.href, '/themes?theme=eidova-default&mode=system');
  assert.equal(navigation.ThemeNavigationLink({ href: '/themes' }).props.href, '/themes');
  const fields = nodes(navigation.ThemeNavigationFields({ searchParams })).filter(node => node.type === 'input');
  assert.deepEqual(Object.fromEntries(fields.map(node => [node.props.name, node.props.value])), { theme: 'eidova-default', mode: 'system' });
});

test('source pagination, breadcrumbs and return links retain appearance and content canonicals stay clean', async () => {
  fixture();
  theme.implementation.revision = 'a'.repeat(64);
  theme.sourceFiles = Array.from({ length: 81 }, (_, index) => ({ path: `file-${index}.ts`, bytes: 10, href: `/theme-assets/example/revision/source/file-${index}.ts` }));
  const route = load('app/themes/[id]/source/page.tsx');
  const routeParams = { ...searchParams, q: 'field notes', tag: ['one', 'two'], 'file-page': '2' };
  const render = async () => nodes(await route.default({ params: Promise.resolve({ id: theme.id }), searchParams: Promise.resolve(routeParams) }));
  const rendered = await render();
  const links = rendered.filter(node => node.type === 'a');
  for (const link of links.filter(node => node.props.href.startsWith('/themes/'))) {
    const url = new URL(link.props.href, 'https://eidova.test');
    assert.equal(url.searchParams.get('theme'), 'artistic', link.props.href);
    assert.equal(url.searchParams.get('mode'), 'dark', link.props.href);
  }
  const next = new URL(links.find(node => node.props.children === 'Next files').props.href, 'https://eidova.test');
  assert.equal(next.searchParams.get('file-page'), '3');
  assert.equal(next.searchParams.get('q'), 'field notes');
  assert.deepEqual(next.searchParams.getAll('tag'), ['one', 'two']);
  const first = new URL(links.find(node => node.props.children === 'Previous files').props.href, 'https://eidova.test');
  assert.equal(first.searchParams.has('file-page'), false);
  assert.equal(first.searchParams.get('q'), 'field notes');
  assert.deepEqual(first.searchParams.getAll('tag'), ['one', 'two']);
  active = { theme: { id: 'cosmic' }, appearance: 'light' };
  const switched = (await render()).filter(node => node.type === 'a' && ['Next files', 'Previous files'].includes(node.props.children));
  for (const link of switched) {
    const url = new URL(link.props.href, 'https://eidova.test');
    assert.equal(url.searchParams.get('theme'), 'cosmic');
    assert.equal(url.searchParams.get('mode'), 'light');
    assert.equal(url.searchParams.get('q'), 'field notes');
    assert.deepEqual(url.searchParams.getAll('tag'), ['one', 'two']);
  }
  const metadata = await route.generateMetadata({ params: Promise.resolve({ id: theme.id }) });
  assert.equal(metadata.alternates.canonical, model.themeDetailHref(theme.id) + '/source');
});

test('catalog and detail route entrypoints forward appearance while their metadata retains content identity', async () => {
  fixture();
  const listing = load('app/themes/page.tsx');
  const detail = load('app/themes/[id]/page.tsx');
  const props = { params: Promise.resolve({ id: theme.id }), searchParams: Promise.resolve(searchParams) };
  for (const route of [listing, detail]) {
    const links = nodes(await route.default(props)).filter(node => node.type === 'a');
    assert.ok(links.length > 0);
    for (const link of links) assert.equal(new URL(link.props.href, 'https://eidova.test').searchParams.get('mode'), 'dark', link.props.href);
  }
  assert.equal((await listing.generateMetadata(props)).alternates.canonical, model.themeListingHref(catalog.filters));
  assert.equal((await detail.generateMetadata(props)).alternates.canonical, model.themeDetailHref(theme.id));
});

function mountProvider(href, initialTheme, initialAppearance, resolveSiteTheme = async id => ({ id }), fonts) {
  const events = new EventTarget();
  const entries = [href];
  let position = 0;
  const window = {
    location: new URL(href),
    setTimeout, clearTimeout,
    get localStorage() { throw new Error('Storage blocked'); },
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
    history: {
      state: null,
      replaceState(_state, _unused, next) { entries[position] = new URL(next, window.location).href; window.location = new URL(entries[position]); },
      pushState(_state, _unused, next) { entries.splice(++position, entries.length, new URL(next, window.location).href); window.location = new URL(entries[position]); },
    },
  };
  const effects = [];
  const refs = [];
  const states = [];
  let refCursor;
  let stateCursor;
  let mounted = false;
  let value;
  let tree;
  const scope = {
    window, URLSearchParams, AbortController, Error,
    navigator: { clipboard: { async writeText() { throw new Error('Clipboard blocked'); } } },
    requestAnimationFrame: () => {},
    require(name) {
      if (name === 'react/jsx-runtime') return { jsx: element, jsxs: element };
      if (name === '../lib/use-hydrated') return { useHydrated: () => true };
      if (name === 'react') return {
        useId: () => 'appearance',
        createContext: () => ({ Provider(props) { value = props.value; return props.children; } }),
        useState(initial) { const index = stateCursor++; if (!(index in states)) states[index] = initial; return [states[index], next => { states[index] = typeof next === 'function' ? next(states[index]) : next; }]; },
        useRef(initial) { const index = refCursor++; return refs[index] ??= { current: initial }; },
        useEffect(effect) { if (!mounted) effects.push(effect); },
      };
      if (name === './SiteThemeProvider') return { useSiteTheme: () => value };
      if (name === './ThemeNavigation') return { ThemeNavigationLink: 'a' };
      if (name.includes('/components/ui/')) return { Button: 'button', Input: 'input' };
      if (name.endsWith('theme-selection')) return selection;
      if (name === './types') return { defaultSiteTheme: { id: 'eidova-default', title: 'Artulo' } };
      if (name === './font-preloads') return load('site-theme/font-preloads.ts');
      if (name === './assets') return {
        parseSiteTheme: input => input,
        resolveSiteTheme,
        stageThemeAssets: async () => ({ dispose() {} }),
        commitThemeAssets: (_assets, commit) => commit(),
      };
      if (name.endsWith('.css')) return {};
      throw new Error('Unexpected provider dependency: ' + name);
    },
  };
  function component(name, globals = {}) {
    const exports = {};
    const compiled = ts.transpileModule(readFileSync(new URL(`site-theme/${name}.tsx`, root), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    new Script(compiled).runInNewContext({ ...scope, ...globals, exports });
    return exports[name];
  }
  const document = { hasFocus: () => true, fonts };
  const SiteThemeProvider = component('SiteThemeProvider', { document });
  const frames = [];
  let ThemeControls;
  const render = () => {
    refCursor = stateCursor = 0;
    tree = SiteThemeProvider({ initialTheme, initialAppearance, children: null });
    for (const effect of effects.splice(0)) effect();
    mounted = true;
  };
  render();
  return {
    window, render, clipboard: scope.navigator.clipboard, get value() { return value; }, get tree() { return tree; },
    document, flushFrames() { for (const frame of frames.splice(0)) frame(); },
    controls() {
      render();
      ThemeControls ??= component('ThemeControls', { document, requestAnimationFrame: frame => frames.push(frame) });
      return nodes(ThemeControls({}));
    },
    async travel(delta) { position += delta; window.location = new URL(entries[position]); events.dispatchEvent(new Event('popstate')); await new Promise(resolve => setImmediate(resolve)); render(); },
  };
}

test('Forward to the default clears the alert from a failed Back and allows another retry', async () => {
  let unavailable = true;
  const view = mountProvider('https://eidova.test/docs?theme=artistic&mode=dark', { id: 'artistic' }, 'dark', async id => {
    if (unavailable) throw new Error('Design unavailable');
    return { id };
  });
  await view.value.resetTheme();
  await view.travel(-1);
  assert.equal(view.value.theme.id, 'eidova-default');
  assert.equal(view.value.error, 'Design unavailable');
  await view.travel(1);
  assert.equal(view.value.theme.id, 'eidova-default');
  assert.equal(view.value.error, null);
  unavailable = false;
  await view.travel(-1);
  assert.equal(view.value.theme.id, 'artistic');
});

test('a refused appearance change keeps the old selection and reports a recoverable error', () => {
  const href = 'https://eidova.test/docs?theme=artistic&mode=light';
  const view = mountProvider(href, { id: 'artistic' }, 'light');
  const { history } = view.window;
  const replace = history.replaceState;
  history.replaceState = () => { throw new Error('History unavailable'); };
  view.value.setAppearance('dark');
  view.render();
  assert.equal(view.value.appearance, 'light');
  assert.equal(view.window.location.href, href);
  assert.match(view.value.error, /appearance/i);
  history.replaceState = replace;
  view.value.setAppearance('dark');
  view.render();
  assert.equal(view.value.appearance, 'dark');
  assert.equal(view.window.location.searchParams.get('mode'), 'dark');
  assert.match(view.value.error, /could not remember/i);
});

function clickControl(view, label) {
  const button = view.controls().find(node => node.type === 'button' && node.props.children === label);
  view.document.activeElement = button;
  button.props.onClick({ currentTarget: button });
}

function pendingCopy(view) {
  const write = Promise.withResolvers();
  let requested;
  view.clipboard.writeText = href => { requested = href; return write.promise; };
  clickControl(view, 'Copy design link');
  assert.equal(requested, view.window.location.href);
  return async outcome => {
    write[outcome]();
    await new Promise(resolve => setImmediate(resolve));
  };
}

function copyFeedback(view) {
  const controls = view.controls();
  return {
    status: controls.find(node => node.props?.role === 'status').props.children,
    link: controls.find(node => node.type === 'input' && node.props.readOnly)?.props.value,
  };
}

test('Reset reports pending without disabling keyboard focus and Back cancels the commit', async () => {
  const href = 'https://eidova.test/docs?theme=artistic&mode=dark';
  const loading = Promise.withResolvers();
  const requested = [];
  const view = mountProvider(href, { id: 'artistic' }, 'dark', undefined, {
    load(font) { requested.push(font); return loading.promise; },
  });
  view.controls();
  view.window.history.pushState(null, '', '#tool-directory');
  const resetting = view.value.resetTheme();
  try {
    const button = view.controls().find(node => node.props?.children === 'Reset website design');
    assert.equal(view.value.pending, 'eidova-default');
    assert.equal(view.value.theme.id, 'artistic');
    assert.equal(button.props.disabled, false);
    assert.equal(button.props['aria-busy'], true);
    assert.equal(button.props['aria-disabled'], true);
    assert.match(copyFeedback(view).status, /current page remains available/);
    button.props.onClick();
    assert.deepEqual(requested, ['400 16px Geist', '500 16px Geist']);
    await view.travel(-1);
  } finally {
    loading.resolve([]);
    await resetting;
  }
  view.render();
  assert.equal(await resetting, false);
  assert.equal(view.value.pending, null);
  assert.equal(view.value.theme.id, 'artistic');
  assert.equal(view.window.location.href, href);
});

for (const timing of ['stay on Copy', 'move before rejection', 'move before frame', 'blur before frame']) {
  test(`manual link respects focus at the scheduled frame: ${timing}`, async () => {
    const href = 'https://eidova.test/docs?theme=artistic&mode=light';
    const view = mountProvider(href, { id: 'artistic' }, 'light');
    const reset = view.controls().find(node => node.props?.children === 'Reset website design');
    const finish = pendingCopy(view);
    if (timing === 'move before rejection') view.document.activeElement = reset;
    await finish('reject');
    const field = view.controls().find(node => node.type === 'input' && node.props.readOnly);
    assert.equal(field.props.value, href);
    let selected = false;
    const input = field.props.ref.current = {
      focus() { view.document.activeElement = this; },
      select() { selected = true; },
    };
    if (timing === 'move before frame') view.document.activeElement = reset;
    if (timing === 'blur before frame') view.document.hasFocus = () => false;
    const previous = view.document.activeElement;
    view.flushFrames();
    const stayed = timing === 'stay on Copy';
    assert.equal(view.document.activeElement, stayed ? input : previous);
    assert.equal(selected, stayed);
    if (previous === reset) {
      field.props.onFocus({ currentTarget: input });
      assert.equal(selected, true, 'The link remains selectable when reached manually');
    }
  });
}

test('manual copy never offers a stale link after a mode or theme change', async () => {
  const view = mountProvider('https://eidova.test/docs?theme=artistic&mode=light#workflow', { id: 'artistic' }, 'light');
  const field = () => view.controls().find(node => node.type === 'input' && node.props.readOnly);
  const stale = [];
  for (const change of [() => view.value.setAppearance('dark'), () => view.value.applyTheme({ id: 'cosmic' })]) {
    clickControl(view, 'Copy design link');
    await new Promise(resolve => setImmediate(resolve));
    const previous = view.window.location.href;
    assert.equal(field().props.value, previous);
    await change();
    assert.notEqual(view.window.location.href, previous);
    const remaining = field();
    if (remaining && remaining.props.value !== view.window.location.href) stale.push(remaining.props.value);
  }
  assert.deepEqual(stale, []);
});

for (const outcome of ['resolve', 'reject']) {
  test(`late clipboard ${outcome} preserves the newer manual link after switching designs`, async () => {
    const view = mountProvider('https://eidova.test/docs?theme=artistic&mode=light#workflow', { id: 'artistic' }, 'light');
    const first = pendingCopy(view);
    await view.value.applyTheme({ id: 'cosmic' });
    assert.equal(view.window.location.searchParams.get('theme'), 'cosmic');
    const second = pendingCopy(view);
    await second('reject');
    const manual = copyFeedback(view);
    assert.equal(manual.link, view.window.location.href);
    assert.match(manual.status, /Select and copy/);
    await first(outcome);
    assert.deepEqual(copyFeedback(view), manual);
  });

  test(`Reset during Apply dismisses a late clipboard ${outcome} even on the same URL`, async () => {
    const href = 'https://eidova.test/docs?theme=eidova-default&mode=system';
    const load = Promise.withResolvers();
    const view = mountProvider(href, { id: 'eidova-default' }, 'system', () => load.promise);
    const first = pendingCopy(view);
    const applying = view.value.applyTheme('artistic');
    view.render();
    assert.equal(view.value.pending, 'artistic');
    clickControl(view, 'Reset website design');
    load.resolve({ id: 'artistic' });
    assert.equal(await applying, false);
    await first(outcome);
    assert.deepEqual(copyFeedback(view), { status: '', link: undefined });
    assert.equal(view.value.pending, null);
    assert.equal(view.window.location.href, href);
    view.value.setAppearance('dark');
    const fresh = pendingCopy(view);
    await fresh('reject');
    assert.equal(copyFeedback(view).link, 'https://eidova.test/docs?theme=eidova-default&mode=dark');
  });
}

test('a late rejection cannot replace newer success for the same link', async () => {
  const view = mountProvider('https://eidova.test/docs?theme=artistic&mode=dark', { id: 'artistic' }, 'dark');
  const first = pendingCopy(view);
  const second = pendingCopy(view);
  await second('resolve');
  const success = copyFeedback(view);
  assert.match(success.status, /Link copied/);
  assert.equal(success.link, undefined);
  await first('reject');
  assert.deepEqual(copyFeedback(view), success);
});

test('Forward to an invalid design warns after fallback and Back restores the valid design', async () => {
  const href = 'https://eidova.test/docs?theme=artistic&mode=dark';
  const view = mountProvider(href, { id: 'artistic' }, 'dark');
  view.window.history.pushState(null, '', '?theme=%2F&mode=light');
  await view.travel(-1);
  await view.travel(1);
  assert.equal(view.value.theme.id, 'eidova-default');
  assert.match(view.value.error, /link is not valid/);
  await view.travel(-1);
  assert.equal(view.value.error, null);
  assert.equal(view.value.theme.id, 'artistic');
  assert.equal(view.window.location.href, href);
});

for (const blocked of [false, true]) {
  test(`correcting an invalid link clears its warning with storage ${blocked ? 'blocked' : 'available'}`, () => {
    const view = mountProvider('https://eidova.test/docs?theme=%2F&mode=light', { id: 'eidova-default' }, 'light');
    view.render();
    assert.match(view.value.error, /link is not valid/);
    if (!blocked) Object.defineProperty(view.window, 'localStorage', { value: { setItem() {} } });
    view.value.setAppearance('dark');
    view.render();
    assert.equal(view.window.location.href, 'https://eidova.test/docs?theme=eidova-default&mode=dark');
    if (blocked) assert.match(view.value.error, /could not remember/);
    else assert.equal(view.value.error, null);
  });
}

test('same-design history restoration keeps the storage warning until a save succeeds', async () => {
  const view = mountProvider('https://eidova.test/docs?theme=eidova-default&mode=light', { id: 'eidova-default' }, 'light');
  await view.value.applyTheme({ id: 'artistic', css: '/theme-assets/artistic/styles.css' });
  view.render();
  assert.match(view.value.error, /could not remember/);
  view.window.history.pushState(null, '', '#workflow');
  await view.travel(-1);
  assert.equal(view.value.theme.id, 'artistic');
  assert.match(view.value.error, /could not remember/);
  const saved = new Map();
  Object.defineProperty(view.window, 'localStorage', { value: { setItem: (key, value) => saved.set(key, value) } });
  view.value.setAppearance('dark');
  view.render();
  assert.equal(view.value.error, null);
  assert.deepEqual(JSON.parse(saved.get(selection.themeSelectionKey)), { version: 1, themeId: 'artistic', appearance: 'dark' });
});

test('provider back, forward and refresh restore explicit choices with localStorage blocked', async () => {
  const view = mountProvider('https://eidova.test/themes?theme=artistic&mode=dark&page=2', { id: 'artistic' }, 'dark');
  await view.value.applyTheme({ id: 'cosmic' });
  view.render();
  view.value.setAppearance('light');
  view.render();
  assert.equal(view.value.theme.id, 'cosmic');
  assert.equal(view.window.location.searchParams.get('page'), '2');
  await view.travel(-1);
  assert.equal(view.value.theme.id, 'artistic');
  assert.equal(view.value.appearance, 'dark');
  await view.travel(1);
  assert.equal(view.value.theme.id, 'cosmic');
  assert.equal(view.value.appearance, 'light');
  const parsed = selection.parseThemeSelection(view.window.location.searchParams);
  const refreshed = mountProvider(view.window.location.href, { id: parsed.themeId }, parsed.appearance);
  assert.equal(refreshed.value.theme.id, 'cosmic');
  assert.equal(refreshed.value.appearance, 'light');
});

test('provider keeps the design usable and discloses failed preference saves until a later save works', async () => {
  for (const failure of ['unavailable', 'quota']) {
    const view = mountProvider('https://eidova.test/docs?page=2&theme=artistic&mode=system#workflow', { id: 'artistic' }, 'system');
    if (failure === 'quota') Object.defineProperty(view.window, 'localStorage', { value: { getItem: () => null, setItem() { throw new Error('Quota exceeded'); } } });
    assert.equal(await view.value.applyTheme({ id: 'cosmic' }), true, failure);
    view.render();
    assert.equal(view.value.theme.id, 'cosmic');
    assert.equal(view.value.readiness, 'ready');
    assert.equal(view.value.pending, null);
    assert.equal(view.value.appearance, 'system');
    assert.match(view.value.error, /applied.*could not remember/i);
    assert.match(view.value.error, /Copy design link/);
    assert.equal(view.window.location.href, 'https://eidova.test/docs?page=2&theme=cosmic&mode=system#workflow');

    view.value.setAppearance('light');
    view.render();
    assert.equal(view.value.appearance, 'light');
    assert.match(view.value.error, /could not remember/i);
    assert.equal(await view.value.resetTheme(), true);
    view.render();
    assert.equal(view.value.theme.id, 'eidova-default');
    assert.equal(view.window.location.searchParams.get('theme'), 'eidova-default');

    const saved = new Map();
    Object.defineProperty(view.window, 'localStorage', { value: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) } });
    view.value.setAppearance('system');
    view.render();
    assert.equal(view.value.error, null);
    assert.deepEqual(JSON.parse(saved.get(selection.themeSelectionKey)), { version: 1, themeId: null, appearance: 'system' });
  }
});

test('preference feedback keeps a load error visible and successful apply retry still clears that error', async () => {
  const view = mountProvider('https://eidova.test/docs?theme=artistic&mode=system', { id: 'artistic' }, 'system');
  const font = '/theme-assets/cosmic/unreviewed/source/custom.woff2';
  const theme = { id: 'cosmic', css: '/theme-assets/cosmic/styles.css', fonts: [font] };
  assert.equal(await view.value.applyTheme(theme), true);
  view.render();
  assert.equal(nodes(view.tree).some(node => node.type === 'link' && node.props.as === 'font'), false, 'Successful staging clears candidate preloads');
  nodes(view.tree).find(node => node.type === 'link' && node.props.rel === 'stylesheet').props.onError();
  view.render();
  const loadError = view.value.error;
  assert.match(loadError, /styles could not load/);
  view.value.setAppearance('dark');
  view.render();
  assert.equal(view.value.error, loadError);
  assert.equal(view.value.readiness, 'error');
  assert.equal(await view.value.applyTheme(theme), true);
  view.render();
  assert.equal(view.value.readiness, 'ready');
  assert.match(view.value.error, /applied.*could not remember/i);

  Object.defineProperty(view.window, 'localStorage', { value: { getItem: () => null, setItem() {} } });
  nodes(view.tree).find(node => node.type === 'link' && node.props.rel === 'stylesheet').props.onError();
  view.render();
  view.value.setAppearance('light');
  view.render();
  assert.equal(view.value.error, loadError, 'Saving an appearance must not clear a stylesheet failure');
  assert.equal(await view.value.applyTheme(theme), true);
  view.render();
  assert.equal(view.value.readiness, 'ready');
  assert.equal(view.value.error, null);

  const fontView = mountProvider('https://eidova.test/docs?theme=cosmic&mode=light', theme, 'light');
  Object.defineProperty(fontView.window, 'localStorage', { value: { getItem: () => null, setItem() {} } });
  const initialFont = nodes(fontView.tree).find(node => node.type === 'link' && node.props.as === 'font');
  assert.equal(initialFont.props.href, font);
  initialFont.props.onError();
  fontView.render();
  const fontError = fontView.value.error;
  assert.match(fontError, /fonts could not load/);
  fontView.value.setAppearance('dark');
  fontView.render();
  assert.equal(fontView.value.error, fontError, 'Saving an appearance must not clear a font failure');
  assert.equal(fontView.value.readiness, 'error');
  assert.equal(await fontView.value.applyTheme(theme), true);
  fontView.render();
  assert.equal(fontView.value.readiness, 'ready');
  assert.equal(fontView.value.error, null);
  assert.equal(nodes(fontView.tree).some(node => node.type === 'link' && node.props.as === 'font'), false);
});
