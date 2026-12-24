import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Script } from 'node:vm';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as jsx from 'react/jsx-runtime';
import { elements, visibleText } from './overhaul-public-contracts.mjs';

const source = readFileSync(new URL('../src/app/themes/[id]/source/page.tsx', import.meta.url), 'utf8');

const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
});
const file = { path: 'example.ts', href: '/files/example.ts', bytes: 7 };
const props = { params: Promise.resolve({ id: 'example' }), searchParams: Promise.resolve({}) };
function load(revision, sourceFiles) {
  const route = {};
  const dependencies = {
    'jsx-runtime': jsx,
    'catalog.module.css': { default: {} },
    'theme-catalog': {
      getTheme: id => ({
        id, title: 'Example', implementation: { revision }, sourceFiles, sourceHref: '/retained',
        provenance: { author: 'Fixture author', license: 'Fixture license', note: '', references: [] },
      }),
      themeDetailHref: id => `/themes/${id}`,
    },
    metadata: { contentMetadata: (title, description, canonical) => ({ title, description, alternates: { canonical } }) },
    PageFrame: { PageFrame: ({ hero, primary }) => React.createElement('main', null, hero, primary) },
    ThemeNavigation: { ThemeNavigationLink: ({ href, children }) => React.createElement('a', { href }, children) },
  };
  new Script(outputText).runInNewContext({ exports: route, require: name => dependencies[name.split('/').at(-1)] });
  return route;
}

test('source route metadata remains noindex and canonical to the source identity', async () => {
  const metadata = await load(undefined, []).generateMetadata(props);
  assert.equal(metadata.title, 'Example source');
  assert.equal(metadata.alternates.canonical, '/themes/example/source');
  assert.equal(metadata.robots.index, false);
  assert.equal(metadata.robots.follow, true);
});

test('inherited and unavailable source states do not claim a complete file listing', async () => {
  for (const [state, message, description] of [
    ['retained', /not been packaged.*Retained catalog source/, /not packaged yet/],
    ['unavailable', /listing is unavailable/, /does not have an available file listing/],
    ['listed', /Versioned source files/, /Inspect the versioned website source/],
  ]) {
    const route = load(state === 'retained' ? undefined : 'a'.repeat(64), state === 'unavailable' ? [] : [file]);
    const html = renderToStaticMarkup(await route.default(props));
    const links = elements(html, 'a');
    assert.match((await route.generateMetadata(props)).description, description);
    assert.match(visibleText(html), message);
    for (const credit of ['Fixture author', 'Fixture license']) {
      assert.equal(visibleText(html).includes(credit), state === 'listed');
    }
    assert.equal(links.some(link => link.href === '/retained'), state === 'retained');
    assert.equal(visibleText(html).includes('Read retained source and notices'), state === 'retained');
    assert.equal(links.some(link => link.href === file.href && 'download' in link), state === 'listed');
    if (state !== 'listed') assert.doesNotMatch(html, /Complete versioned source, assets and notices|example\.ts/);
  }
});
