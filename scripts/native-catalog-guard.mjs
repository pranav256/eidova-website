import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import ts from 'typescript';

const routeModule = /(?:^|\/)(?:page|layout|template|default|loading|error|global-error|not-found|route|sitemap|robots|manifest|icon|apple-icon|opengraph-image|twitter-image)\.(?:[cm]?[jt]sx?)$/;
const catalogPayloads = new Set(['src/catalog-themes.json', 'src/resource-catalog.json', 'public/theme-assets/index.json', 'src/previews/source-catalog.json']);
const sourceModule = /\.[cm]?[jt]sx?$/;
const slash = value => value.split(sep).join('/');

export function assertCatalogIdentity({ palettes, entries, families, generated }) {
  const grouped = families.flatMap(family => [family.representative, ...family.variants]);
  assert.equal(new Set(grouped).size, grouped.length, 'Each selectable theme belongs to one live family');
  assert.deepEqual([...grouped].sort(), Object.keys(palettes).sort(), 'Live family metadata covers exactly the approved themes');
  assert.ok(!Object.hasOwn(palettes, 'eidova-default'), 'The base appearance URL value is reserved');
  assert.equal(Object.keys(palettes).length, 61, 'Only the 61 approved themes are selectable');
  assert.ok(!Object.hasOwn(palettes, 'airtable'), 'The Maybe selection remains excluded');
  const systems = entries.filter(entry => entry.kind === 'design-systems');
  assert.equal(new Set(systems.map(entry => entry.id)).size, systems.length);
  assert.equal(systems.length, 152, 'All original design-system source packages remain available');
  for (const [id, palette] of Object.entries(palettes)) {
    for (const mode of ['light', 'dark']) {
      assert.ok(palette.modes[mode], id + ': missing ' + mode);
      for (const key of ['--background', '--foreground', '--primary', '--primary-foreground', '--radius', '--font-sans']) {
        assert.equal(typeof palette.modes[mode].tokens[key], 'string', id + ': missing ' + key);
      }
    }
  }
  const websites = entries.filter(entry => entry.category === 'Website themes' || entry.category === 'Draft website themes');
  const websiteIds = new Set(websites.map(entry => entry.id));
  const canonicalIds = [...websites.map(entry => entry.id), ...Object.keys(palettes)];
  assert.equal(websites.length, 391, 'All original website identities remain available');
  assert.equal(canonicalIds.length, 452, 'The canonical catalog includes 391 websites and 61 systems');
  assert.equal(new Set(canonicalIds).size, 452, 'Every canonical identity occurs exactly once');
  assert.deepEqual(generated.entries.map(entry => entry.id).sort(), [...canonicalIds].sort(), 'Generated metadata preserves all 452 canonical identities');
  for (const entry of generated.entries) {
    assert.equal(entry.classification, websiteIds.has(entry.id) ? 'website' : 'system', entry.id + ': canonical classification changed');
  }
  return { themes: canonicalIds.length, palettes: Object.keys(palettes).length, sourcePackages: systems.length };
}

function moduleImports(file, text) {
  if (extname(file) === '.css') {
    const imports = [];
    const css = text.replace(/\/\*[\s\S]*?\*\//g, comment => comment.replace(/[^\n]/g, ' '));
    const pattern = /(?:^|[;}])\s*@import\s+(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^\s);]+))/g;
    for (const match of css.matchAll(pattern)) {
      imports.push({ specifier: match[1] ?? match[2] ?? match[3], typeOnly: false, line: css.slice(0, match.index).split('\n').length });
    }
    assert.equal((css.match(/(?:^|[;}])\s*@import\b/g) ?? []).length, imports.length, file + ': unanalyzed CSS import');
    return { imports, client: false };
  }
  if (!sourceModule.test(file)) return { imports: [], client: false };
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  assert.equal(source.parseDiagnostics.length, 0, file + ': source syntax must parse before import coverage can pass');
  let client = false;
  for (const statement of source.statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isStringLiteralLike(statement.expression)) break;
    if (statement.expression.text === 'use client') client = true;
  }
  const imports = [];
  function add(node, specifier, typeOnly = false) {
    const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
    assert.ok(specifier && ts.isStringLiteralLike(specifier), `${file}:${line}: unanalyzed nonliteral module import`);
    imports.push({ specifier: specifier.text, typeOnly, line });
  }
  function visit(node) {
    if (ts.isImportDeclaration(node)) {
      const clause = node.importClause;
      const bindings = clause?.namedBindings;
      const typeOnly = clause?.isTypeOnly || (!clause?.name && bindings && ts.isNamedImports(bindings) && bindings.elements.length > 0 && bindings.elements.every(binding => binding.isTypeOnly));
      add(node, node.moduleSpecifier, Boolean(typeOnly));
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
      const bindings = node.exportClause;
      const typeOnly = node.isTypeOnly || (bindings && ts.isNamedExports(bindings) && bindings.elements.length > 0 && bindings.elements.every(binding => binding.isTypeOnly));
      add(node, node.moduleSpecifier, Boolean(typeOnly));
    } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      add(node, node.moduleReference.expression, node.isTypeOnly);
    } else if (ts.isImportTypeNode(node)) {
      add(node, ts.isLiteralTypeNode(node.argument) ? node.argument.literal : undefined, true);
      return;
    } else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || ts.isIdentifier(node.expression) && node.expression.text === 'require')) {
      add(node, node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return { imports, client };
}

export function checkNativeCatalogImports({ root = process.cwd(), sources } = {}) {
  root = resolve(root);
  const virtual = sources && new Map(Object.entries(sources).map(([file, content]) => [resolve(root, file), content]));
  const read = file => virtual ? virtual.get(resolve(file)) : readFileSync(file, 'utf8');
  const fileExists = file => virtual ? virtual.has(resolve(file)) : ts.sys.fileExists(file);
  const directoryExists = directory => virtual ? [...virtual.keys()].some(file => file.startsWith(resolve(directory) + sep)) : ts.sys.directoryExists(directory);
  const display = file => slash(relative(root, file));
  const config = ts.readConfigFile(join(root, 'tsconfig.json'), read);
  assert.ok(!config.error, 'Read tsconfig before resolving native imports');
  const { options, errors } = ts.convertCompilerOptionsFromJson(config.config.compilerOptions, root);
  assert.equal(errors.length, 0, 'Native import guard must understand current compiler options');
  const host = { fileExists, readFile: read, directoryExists, getCurrentDirectory: () => root };
  function routeFiles(directory) {
    return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
      const file = join(directory, entry.name);
      return entry.isDirectory() ? routeFiles(file) : routeModule.test(slash(file)) ? [file] : [];
    });
  }
  const roots = (virtual ? [...virtual.keys()].filter(file => display(file).startsWith('src/app/') && routeModule.test(slash(file))) : routeFiles(join(root, 'src/app'))).sort();
  assert.ok(roots.length > 0, 'No native App Router entrypoints found');
  const nodes = new Map();
  const edges = [];
  function nodeFor(file) {
    if (nodes.has(file)) return nodes.get(file);
    const local = display(file);
    // JSON and media are graph leaves; the boundary check must not load the full source library.
    const parsed = sourceModule.test(file) || extname(file) === '.css' ? moduleImports(local, read(file)) : { imports: [], client: false };
    const imports = parsed.imports.map(item => {
      if (!item.specifier.startsWith('.') && !item.specifier.startsWith('@/')) return { ...item, external: true };
      const specifier = item.specifier.split(/[?#]/, 1)[0];
      const base = specifier.startsWith('@/') ? join(root, 'src', specifier.slice(2)) : resolve(dirname(file), specifier);
      const resolution = !sourceModule.test(base) && extname(base) && fileExists(base) ? base : ts.resolveModuleName(specifier, file, options, host).resolvedModule?.resolvedFileName;
      const resolved = resolution && resolve(resolution);
      assert.ok(resolved && fileExists(resolved), `${local}:${item.line}: missing local import ${item.specifier}`);
      assert.ok(!relative(root, resolved).startsWith('..') && !relative(root, resolved).split(sep).includes('node_modules'), `${local}:${item.line}: local import leaves first-party source ${item.specifier}`);
      const edge = { from: local, to: display(resolved), specifier: item.specifier, line: item.line, typeOnly: item.typeOnly };
      edges.push(edge);
      return { ...item, resolved };
    });
    const node = { client: parsed.client, imports };
    nodes.set(file, node);
    return node;
  }
  const visited = new Set();
  const scopes = new Map();
  function walk(file, scope, chain = []) {
    const local = display(file);
    const node = nodeFor(file);
    const current = scope !== 'types' && scope !== 'palette' && node.client ? 'client' : scope;
    const trace = [...chain, local];
    assert.ok(current !== 'client' || !(catalogPayloads.has(local) || local.startsWith('public/theme-assets/catalog/')), `Full catalog payload in client import closure: ${trace.join(' -> ')}`);
    assert.ok(current !== 'palette' || local !== 'src/resource-catalog.json', `Shared palettes must not load the source library: ${trace.join(' -> ')}`);
    assert.ok(current !== 'client' || !node.imports.some(item => item.external && item.specifier === 'server-only' && !item.typeOnly), `Client import crosses server-only boundary: ${trace.join(' -> ')}`);
    const key = current + ':' + file;
    if (visited.has(key)) return;
    visited.add(key);
    if (!scopes.has(local)) scopes.set(local, new Set());
    scopes.get(local).add(current);
    for (const item of node.imports) {
      if (item.resolved) walk(item.resolved, current === 'types' || item.typeOnly ? 'types' : current, trace);
    }
  }
  for (const rootFile of roots) walk(rootFile, 'server');
  const palettes = join(root, 'src/design-catalog.ts');
  if (fileExists(palettes)) walk(palettes, 'palette');
  return {
    roots: roots.map(display),
    files: [...scopes].map(([file, values]) => ({ file, scopes: [...values].sort() })).sort((a, b) => a.file.localeCompare(b.file)),
    edges,
    limits: ['First-party literal module and local CSS imports only; package internals and media bodies are not traversed.', 'Nonliteral module imports fail as unanalyzed. Runtime fetches, serialized props, bundle bytes and tree shaking require separate checks.'],
  };
}
