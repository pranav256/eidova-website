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
const element = (type, props) => ({ type, props });
const firstParam = value => Array.isArray(value) ? value[0] ?? '' : value ?? '';
const cache = new Map();
let active;
const example = {
  id: 'example', title: 'Example', description: 'Complete website example', category: 'Editorial',
  coverHref: '/theme-covers/example.webp',
  design: { summary: 'A complete editorial composition for the example website.' },
  implementation: { adapterAvailable: true, rendered: false },
  sourceHref: '/resources?resource=example&resource-kind=websites#source',
};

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
      if (name.endsWith('.css')) return {};
      if (name.includes('/components/ui/') || name.endsWith('/migration/FormControls.client')) return { Button: props => element('button', props), Input: props => element('input', props) };
      if (name.endsWith('SiteThemeProvider')) return { useSiteTheme: () => active };
      if (name.endsWith('/site-theme') || name.endsWith('/ThemeControls')) return { ApplyThemeButton: props => element('button', props) };
      if (name.endsWith('/migration/PageFrame')) return { PageFrame: props => element('frame', props) };
      if (name.endsWith('/migration/NativeFilterForm.client')) return { NativeFilterForm: props => element('form', props) };
      if (name === './metadata' || name.endsWith('/migration/metadata')) return {
        firstParam, mcpEndpoint: 'https://eidova.test/mcp', mcpRepository: 'https://github.com/example/eidova-mcp',
        contentMetadata: (_title, _description, canonical) => ({ alternates: { canonical } }),
      };
      if (name.endsWith('/lib/theme-catalog')) return {
        ...load('catalog/model.ts'), getTheme: () => example, getThemeIds: () => [example.id],
        getThemeCatalog: () => ({ filters: { query: 'book', page: 2 }, items: [example], first: 25, last: 48, total: 60, totalCatalog: 452, pageCount: 3 }),
      };
      for (const component of ['Setup', 'ResourceActions', 'WebsitePreview', 'CopyText', 'PrintStudy']) {
        if (name.endsWith('/migration/' + component + '.client')) return { [component]: props => element(component, props) };
      }
      for (const component of ['FerrariSculpture', 'SystemSpecimen', 'SystemExamples', 'ThemeStudy']) {
        if (name.endsWith('/' + component) || name.endsWith('/' + component + '.client')) return { [component]: props => element(component, props) };
      }
      if (!name.startsWith('.')) return require(name);
      const target = resolve(dirname(path), name);
      if (target.endsWith('.json')) return { default: require(target) };
      return load(pathToFileURL(target + (existsSync(target + '.tsx') ? '.tsx' : '.ts')).href);
    },
  });
  cache.set(path, exports);
  return exports;
}

function nodes(tree) {
  if (!tree || typeof tree !== 'object') return [];
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (typeof tree.type === 'function') return nodes(tree.type(tree.props));
  return [tree, ...Object.values(tree.props ?? {}).flatMap(nodes)];
}

const searchParams = { theme: 'artistic', mode: 'dark', q: 'design', kind: 'design-systems', preview: 'example', page: '2', 'tool-q': 'forms' };
const routes = ['page.tsx', 'docs/page.tsx', 'resources/page.tsx', 'playground/page.tsx', 'setup/page.tsx', 'components/page.tsx', 'foundations/page.tsx'];
const product = href => /^\/(?:$|themes(?:\/|\?|$)|components(?:\?|#|$)|foundations(?:\?|#|$)|docs(?:\?|#|$)|setup(?:\?|#|$)|resources(?:\?|#|$)|playground(?:\?|#|$))/.test(href);
const choices = [
  { theme: { id: 'artistic' }, appearance: 'dark' },
  { theme: { id: 'cosmic' }, appearance: 'light' },
  { theme: { id: 'eidova-default' }, appearance: 'system' },
];

for (const path of routes) {
  test(`${path}: native product links carry explicit appearance, then update in place after selection and reset`, async () => {
    active = choices[0];
    const tree = await load('app/' + path).default({ searchParams: Promise.resolve(searchParams) });
    for (const choice of choices) {
      active = choice;
      const links = nodes(tree).filter(node => node.type === 'a' && product(node.props.href));
      assert.ok(links.length > 0, path + ': exercise actual page links');
      for (const link of links) {
        const url = new URL(link.props.href, 'https://eidova.test');
        assert.equal(url.searchParams.get('theme'), choice.theme.id, link.props.href);
        assert.equal(url.searchParams.get('mode'), choice.appearance, link.props.href);
      }
    }
  });
}

for (const path of ['docs/page.tsx', 'resources/page.tsx', 'playground/page.tsx']) {
  test(`${path}: native GET fields follow current selection without stale server values`, async () => {
    active = choices[0];
    const tree = await load('app/' + path).default({ searchParams: Promise.resolve(searchParams) });
    for (const choice of choices) {
      active = choice;
      const forms = nodes(tree).filter(node => node.type === 'form');
      assert.equal(forms.length, 1);
      assert.equal(forms[0].props.method ?? 'get', 'get');
      const fields = nodes(forms[0]).filter(node => node.type === 'input' && node.props.type === 'hidden');
      const appearance = fields.filter(node => ['theme', 'mode'].includes(node.props.name));
      assert.equal(appearance.length, 2, 'one field per appearance dimension');
      assert.deepEqual(Object.fromEntries(appearance.map(node => [node.props.name, node.props.value])), { theme: choice.theme.id, mode: choice.appearance });
      if (path.startsWith('playground')) assert.equal(fields.find(node => node.props.name === 'preview').props.value, 'example');
    }
  });
}

test('content navigation retains resource filters, preview pagination, fragments, external links and raw downloads', async () => {
  active = choices[0];
  const trees = await Promise.all(routes.map(path => load('app/' + path).default({ searchParams: Promise.resolve(searchParams) })));
  const rendered = trees.flatMap(nodes);
  const links = rendered.filter(node => node.type === 'a');
  assert.ok(rendered.some(node => node.props?.id === 'connect'), 'Existing incoming setup fragments retain their target.');
  assert.ok(links.some(node => node.props.href === '#tool-directory'));
  assert.ok(links.some(node => node.props.href === '/llms.txt'));
  assert.ok(links.some(node => node.props.href === 'https://github.com/example/eidova-mcp/blob/main/docs/CLIENTS.md'));
  const downloads = links.filter(node => node.props.download);
  assert.ok(downloads.length > 0);
  for (const link of downloads) {
    assert.match(link.props.href, /^\/api\/resources\//);
    assert.equal(new URL(link.props.href, 'https://eidova.test').searchParams.has('theme'), false);
  }
  const more = links.find(node => node.props.children === 'Show more resources');
  assert.ok(more, 'fixture must expose bounded resource pagination');
  const moreUrl = new URL(more.props.href, 'https://eidova.test');
  assert.equal(moreUrl.searchParams.get('q'), 'design');
  assert.equal(moreUrl.searchParams.get('kind'), 'design-systems');
  assert.equal(moreUrl.searchParams.get('limit'), '32');
  const next = nodes(trees[3]).find(node => node.type === 'a' && node.props.children === 'Next');
  const nextUrl = new URL(next.props.href, 'https://eidova.test');
  assert.equal(nextUrl.searchParams.get('q'), 'design');
  assert.equal(nextUrl.searchParams.get('page'), '3');
  assert.equal(nextUrl.searchParams.get('preview'), 'example');
  assert.equal(nextUrl.hash, '#playground');
  const setupGuide = links.find(node => node.props.href.startsWith('/docs') && new URL(node.props.href, 'https://eidova.test').hash === '#workflow');
  assert.equal(new URL(setupGuide.props.href, 'https://eidova.test').pathname, '/docs');
  for (const path of routes.filter(path => path !== 'resources/page.tsx')) {
    const metadata = load('app/' + path).metadata;
    assert.equal(metadata.alternates.canonical, path === 'page.tsx' ? '/' : '/' + path.split('/')[0]);
  }
  const metadata = await load('app/resources/page.tsx').generateMetadata({ searchParams: Promise.resolve(searchParams) });
  assert.equal(metadata.alternates.canonical, '/resources?q=design&kind=design-systems');
});
