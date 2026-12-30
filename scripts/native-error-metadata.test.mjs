import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { Script } from 'node:vm';
import ts from 'typescript';
import brand from '../src/brand.json' with { type: 'json' };

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

function load(path, env = {}) {
  const exports = {};
  const compiled = ts.transpileModule(read(path), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Script(compiled, { filename: path }).runInNewContext({
    exports, URL, process: { env },
    require(name) {
      if (name.endsWith('/brand.json')) return { default: brand };
      if (name.endsWith('/metadata')) return load('src/migration/metadata.ts', env);
      if (name.endsWith('/ThemeBootstrapScript')) return {};
      if (name === 'react/jsx-runtime' || name.endsWith('.css')) return {};
      throw new Error('Unexpected metadata dependency: ' + name);
    },
  });
  return exports;
}

function crawlPolicy(env) {
  if (existsSync(new URL('../src/app/robots.ts', import.meta.url))) return load('src/app/robots.ts', env).default();
  const text = read('public/robots.txt');
  const values = name => [...text.matchAll(new RegExp(`^${name}:\\s*(.*)$`, 'gmi'))].map(match => match[1].trim());
  return { sitemap: values('Sitemap')[0], rules: { userAgent: values('User-agent')[0], allow: values('Allow')[0], disallow: values('Disallow') } };
}

test('robots uses the same configured production origin as public metadata and sitemap', () => {
  for (const configured of [undefined, 'https://design.example', 'https://design.example/']) {
    const env = configured ? { NEXT_PUBLIC_SITE_URL: configured } : {};
    const { siteOrigin } = load('src/migration/metadata.ts', env);
    assert.equal(crawlPolicy(env).sitemap, siteOrigin.replace(/\/$/, '') + '/sitemap.xml');
  }
});

test('robots preserves public crawling and existing private/API restrictions', () => {
  const { rules } = crawlPolicy({});
  assert.equal(rules.userAgent, '*');
  assert.equal(rules.allow, '/');
  assert.deepEqual(Array.from(rules.disallow), ['/api/', '/?specimen=']);
});

test('robots has only one route implementation', () => {
  const paths = ['src/app/robots.ts', 'public/robots.txt'].filter(path => existsSync(new URL('../' + path, import.meta.url)));
  assert.equal(paths.length, 1, 'a public static file must not conflict with the native robots route');
});

test('the root layout does not add a Home canonical to native not-found metadata', () => {
  const root = load('src/app/layout.tsx').metadata;
  const missing = load('src/app/not-found.tsx').metadata;
  assert.equal(root.alternates?.canonical ?? null, null);
  assert.equal(root.openGraph?.url ?? null, null);
  assert.equal(missing.alternates?.canonical ?? null, null);
  assert.equal(missing.openGraph?.url ?? null, null);
  assert.equal(missing.robots.index, false);
});
