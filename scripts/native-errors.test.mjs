import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Script } from 'node:vm';
import ts from 'typescript';
import brand from '../src/brand.json' with { type: 'json' };

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const element = (type, props) => ({ type, props: props ?? {} });

function load(path, react = {}, globals = {}) {
  const exports = {};
  const compiled = ts.transpileModule(read(path), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Script(compiled, { filename: path }).runInNewContext({
    exports, URLSearchParams, ...globals,
    require(name) {
      if (name.endsWith('/brand.json')) return { default: brand };
      if (name === 'react/jsx-runtime') return { jsx: element, jsxs: element, Fragment: 'fragment' };
      if (name === 'react') return react;
      if (name === '../components/ui/button') return { Button: 'button' };
      if (name.endsWith('/PageFrame')) return { PageFrame: 'page-frame' };
      if (name.endsWith('/metadata')) return load('src/migration/metadata.ts');
      if (name.endsWith('/theme-selection')) return load('src/lib/theme-selection.ts');
      throw new Error('Unexpected error-route dependency: ' + name);
    },
    process: { env: {} },
  });
  return exports;
}

function nodes(tree) {
  if (!tree || typeof tree !== 'object') return [];
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!('type' in tree) || !tree.props) return [];
  return [tree, ...Object.values(tree.props).flatMap(nodes)];
}

for (const path of ['src/app/not-found.tsx', 'src/app/themes/not-found.tsx']) {
  test(path + ' identifies a missing page, noindexes it and omits a successful-page canonical', () => {
    const { metadata } = load(path);
    assert.ok(metadata, 'the boundary must declare useful missing-page metadata');
    assert.match(metadata.title, /not found/i);
    assert.ok(metadata.description.length > 30);
    assert.equal(metadata.robots?.index, false);
    assert.equal(metadata.robots?.follow, true);
    assert.equal(metadata.alternates?.canonical ?? null, null);
    assert.equal(metadata.openGraph?.url ?? null, null);
  });

  test(path + ' offers native recovery links to existing routes without replacing not-found handling', () => {
    const tree = load(path).default();
    const links = nodes(tree).filter(node => node.type === 'a');
    assert.ok(links.some(link => link.props.href === '/themes'));
    for (const link of links) {
      assert.match(link.props.href, /^\/(?:themes|resources|docs)?$/);
      read('src/app' + (link.props.href === '/' ? '' : link.props.href) + '/page.tsx');
      assert.equal(link.props.onClick, undefined, 'recovery remains ordinary browser navigation');
    }
    assert.doesNotMatch(read(path), /redirect\(|router\.(?:push|replace)\(|window\.location/);
    assert.equal(nodes(tree).filter(node => node.type === 'h1').length, 1);
  });
}

function errorView(search = '', withRetry = true) {
  const effects = [];
  const state = [];
  let cursor = 0;
  let focusCount = 0;
  const component = load('src/app/error.tsx', {
    useRef: () => ({ current: { focus() { focusCount++; } } }),
    useEffect: effect => effects.push(effect),
    useState(initial) {
      const index = cursor++;
      if (!(index in state)) state[index] = initial;
      return [state[index], value => { state[index] = value; }];
    },
  }, { window: { location: { search } } }).default;
  let retries = 0;
  let resets = 0;
  const render = () => {
    cursor = 0;
    return component({ error: new Error('private server diagnostic'), reset() { resets++; }, ...(withRetry ? { retry() { retries++; } } : {}) });
  };
  const initial = render();
  for (const effect of effects.splice(0)) effect();
  return { initial, tree: render(), get focusCount() { return focusCount; }, get retries() { return retries; }, get resets() { return resets; } };
}

test('runtime failure announces the problem, focuses its heading and exposes no private diagnostic or storage guarantee', () => {
  const view = errorView();
  const all = nodes(view.tree);
  const main = all.find(node => node.type === 'main');
  const heading = all.find(node => node.type === 'h1');
  assert.equal(main.props['aria-labelledby'], heading.props.id);
  assert.equal(heading.props.tabIndex, -1);
  assert.equal(view.focusCount, 1);
  assert.ok(all.some(node => node.props.role === 'alert'));
  assert.ok(all.some(node => node.type === 'meta' && node.props.name === 'robots' && /noindex/.test(node.props.content)));
  assert.ok(all.some(node => node.type === 'title'));
  const serialized = JSON.stringify(view.tree);
  assert.doesNotMatch(serialized, /private server diagnostic|saved preferences remain available/);
});

test('retry is user-initiated and calls the framework refetch callback; home remains a separate native choice', () => {
  const view = errorView();
  assert.equal(view.retries, 0);
  const retry = nodes(view.tree).find(node => node.type === 'button');
  assert.equal(retry.props.type, 'button');
  retry.props.onClick();
  assert.equal(view.retries, 1);
  assert.equal(view.resets, 0, 'the refetch callback owns resetting; do not invoke both');
  const home = nodes(view.tree).find(node => node.type === 'a');
  assert.equal(home.props.href, '/');
  assert.equal(home.props.onClick, undefined);
});

test('reset remains usable when the framework only supplies reset', () => {
  const view = errorView('', false);
  assert.equal(view.resets, 0);
  const retry = nodes(view.tree).find(node => node.type === 'button');
  assert.equal(typeof retry.props.onClick, 'function');
  retry.props.onClick();
  assert.equal(view.resets, 1);
  assert.equal(view.retries, 0);
});

test('home recovery preserves explicit appearance without carrying route queries or depending on browser storage', () => {
  for (const [search, expected] of [
    ['', '/'],
    ['?theme=paper-archive&mode=dark&q=private&file-page=4', '/?theme=paper-archive&mode=dark'],
    ['?mode=system', '/?mode=system'],
    ['?theme=eidova-default', '/?theme=eidova-default'],
    ['?theme=https%3A%2F%2Fevil.test%2F&mode=dark', '/?mode=dark'],
    ['?theme=paper-archive&mode=invalid', '/?theme=paper-archive'],
    ['?theme=&mode=', '/'],
    ['?theme=paper-archive&theme=cosmic&mode=light&mode=dark', '/?theme=paper-archive&mode=light'],
  ]) {
    const view = errorView(search);
    const home = nodes(view.tree).find(node => node.type === 'a');
    assert.equal(home.props.href, expected);
    assert.equal(new URL(home.props.href, 'https://eidova.test').origin, 'https://eidova.test');
    assert.equal(nodes(view.initial).find(node => node.type === 'a').props.href, '/', 'initial render is deterministic');
  }
});
