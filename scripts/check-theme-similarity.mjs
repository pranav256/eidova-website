import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createThemeSimilarityIndex, themeSimilarityWeights } from '../src/theme-similarity.ts';
import { planThemeConsolidations } from './consolidate-themes.mjs';

const catalog = JSON.parse(await readFile('src/catalog-themes.json', 'utf8'));
const started = performance.now();
const index = createThemeSimilarityIndex(catalog);
const buildMilliseconds = Math.round(performance.now() - started);
assert.equal(Object.values(themeSimilarityWeights).reduce((a, b) => a + b, 0), 100);
assert.equal(index.exactGroups.length, 0, 'The curated catalog has no identical palette aliases');
assert.equal(index.exactOwner('artistic'), 'artistic');
assert.equal(index.exactOwner('warm-editorial'), undefined, 'Retired aliases are absent from comparisons');
assert.deepEqual(index.matches('not-a-theme'), []);
assert.equal(index.compare('not-a-theme', 'linear'), undefined);
assert.ok(index.pairs.length > 0);
assert.equal(new Set(index.pairs.map(pair => [pair.a, pair.b].sort().join(':'))).size, index.pairs.length);
const boundary = index.pairs.find(pair => pair.score === 40);
assert.ok(boundary, 'The catalog exercises the inclusive cutoff');
assert.ok(index.matches(boundary.a, 40).some(match => match.id === boundary.b));
assert.ok(!index.matches(boundary.a, 41).some(match => match.id === boundary.b));
for (const [id] of Object.entries(catalog)) {
  const matches = index.matches(id);
  assert.ok(matches.every(match => match.id !== id && match.score >= 40 && match.score <= 100));
  assert.ok(matches.every((match, position) => position === 0 || match.score <= matches[position - 1].score));
  for (const match of index.matches(id, 0)) {
    assert.equal(index.compare(match.id, id).score, match.score, 'Similarity must be symmetric');
    assert.ok(Object.values(match.breakdown).every(value => Number.isFinite(value) && value >= 0 && value <= 100));
  }
}

const fixture = (primary, font = 'Inter, sans-serif', radius = '8px') => ({ title: primary, scheme: 'light', modes: Object.fromEntries(['light', 'dark'].map(mode => [mode, { tokens: { ...catalog.dramatic.modes[mode].tokens, '--primary': primary, '--font-sans': font, '--font-display': font, '--radius': radius }, siteOverrides: { ...catalog.dramatic.modes[mode].siteOverrides, '--action': primary } }])) });
const variations = createThemeSimilarityIndex({ base: fixture('#ff0000'), identical: fixture('#ff0000'), same: fixture('#f00'), recolored: fixture('#0000ff'), restyled: fixture('#0000ff', 'Georgia, serif', '0') });
assert.deepEqual(variations.exactGroups, [{ owner: 'base', ids: ['base', 'identical'] }]);
assert.equal(variations.exactOwner('identical'), 'base');
assert.equal(variations.compare('base', 'identical').score, 100);
assert.equal(variations.compare('base', 'identical').exact, true);
assert.equal(variations.compare('base', 'same').score, 99, 'Equivalent color syntax matches visually without claiming identical tokens');
assert.equal(variations.compare('base', 'same').exact, false);
assert.ok(variations.compare('base', 'recolored').score < 65, 'Shared neutral surfaces cannot dominate a different accent');
assert.ok(variations.compare('base', 'restyled').score < variations.compare('base', 'recolored').score, 'Fonts and corners affect the score');
assert.ok(variations.compare('base', 'restyled').score < 40, 'Only neutral surfaces in common are not a close match');

const bundled = (changes = {}) => ({ ...fixture('#ff0000'), category: 'Fixture', source: 'bundled', componentSource: 'shared', sourceUri: 'design://eidova/design-systems/fixture', ...changes });
const clone = value => structuredClone(value);
const automatic = { alpha: bundled(), beta: bundled(), gamma: bundled({ ...fixture('#0000ff') }) };
const automaticPlan = planThemeConsolidations(automatic);
assert.deepEqual(automaticPlan.retirements, { beta: 'alpha' }, 'Only an exact alias with a shared implementation can retire');
assert.deepEqual(planThemeConsolidations(Object.fromEntries(Object.entries(automatic).reverse())), automaticPlan, 'Catalog order cannot change the plan');
assert.deepEqual(planThemeConsolidations(automatic, { previous: 'beta', older: 'previous' }).redirects, { alpha: 'beta', older: 'beta', previous: 'beta' }, 'Existing canonical references take priority and redirects are flattened');
assert.deepEqual(planThemeConsolidations({ zNative: bundled({ source: 'registry' }), alpha: bundled(), secondNative: bundled({ source: 'registry' }) }, { old: 'alpha' }).retirements, { alpha: 'secondNative' }, 'Native themes remain and take priority over incoming references');
assert.deepEqual(planThemeConsolidations({ template: bundled({ sourceUri: 'design://eidova/design-templates/example' }), original: bundled() }).retirements, { template: 'original' }, 'Original design-system sources beat extracted templates');
assert.deepEqual(planThemeConsolidations({ plugin: bundled({ sourceUri: 'design://eidova/plugins/example' }), original: bundled() }).retirements, { plugin: 'original' }, 'Original design-system sources beat extracted plugins');
assert.deepEqual(planThemeConsolidations({ alpha: bundled(), beta: bundled({ category: 'Only member' }) }).retirements, {}, 'The last theme in a source category must remain');
assert.deepEqual(planThemeConsolidations({ alpha: bundled({ source: 'registry' }), beta: bundled({ source: 'registry' }) }).retirements, {}, 'All native registry choices are protected');
for (const [name, modify] of [
  ['fallback font', theme => { theme.modes.light.tokens['--font-sans'] = 'Inter, Georgia, serif'; }],
  ['corners', theme => { theme.modes.light.tokens['--radius'] = '9px'; }],
  ['alternate appearance', theme => { theme.modes.dark.siteOverrides['--action'] = '#0000ff'; }],
  ['native scheme', theme => { theme.scheme = 'dark'; }],
  ['other effective tokens', theme => { theme.modes.light.tokens['--border'] = '#123456'; }],
  ['scaffold', theme => { theme.componentSource = 'different'; }],
  ['missing scaffold', theme => { delete theme.componentSource; }],
  ['empty scaffold', theme => { theme.componentSource = ' '; }],
]) {
  const beta = clone(automatic.beta);
  modify(beta);
  assert.deepEqual(planThemeConsolidations({ alpha: automatic.alpha, beta }).retirements, {}, `${name} differences prevent automatic retirement`);
}
const followup = planThemeConsolidations(Object.fromEntries(automaticPlan.retainedIds.map(id => [id, automatic[id]])), automaticPlan.redirects);
assert.deepEqual(followup.retirements, {}, 'Applying a plan a second time is a no-op');
assert.deepEqual(followup.redirects, automaticPlan.redirects, 'Repeated runs preserve direct redirects');
assert.throws(() => planThemeConsolidations(automatic, { old: 'missing' }), /missing retained replacement/);
assert.throws(() => planThemeConsolidations(automatic, { old: 'older', older: 'old' }), /consolidation cycle/);
assert.throws(() => planThemeConsolidations(automatic, { alpha: 'beta' }), /selectable theme cannot also be retired/);
assert.deepEqual(planThemeConsolidations(catalog).retirements, {}, 'The current catalog has no proven automatic retirements');

const temporaryRoot = path.resolve(tmpdir());
const workspace = await mkdtemp(path.join(temporaryRoot, 'eidova-consolidation-check-'));
try {
  const website = path.join(workspace, 'eidova-website');
  const mcp = path.join(workspace, 'eidova-mcp');
  await Promise.all([path.join(website, 'scripts'), path.join(website, 'src'), path.join(mcp, 'scripts'), path.join(mcp, 'src')].map(directory => mkdir(directory, { recursive: true })));
  await writeFile(path.join(workspace, 'package.json'), '{"type":"module"}\n');
  const cli = path.join(website, 'scripts/consolidate-themes.mjs');
  await copyFile(new URL('./consolidate-themes.mjs', import.meta.url), cli);
  await copyFile(new URL('../src/theme-similarity.ts', import.meta.url), path.join(website, 'src/theme-similarity.ts'));
  const files = [path.join(mcp, 'src/theme-consolidations.ts'), path.join(website, 'src/catalog-themes.json'), path.join(website, 'src/theme-consolidations.json')];
  const previous = { previous: 'beta', older: 'previous' };
  const prefix = '// Fixture policy\r\nexport const themeConsolidations: Readonly<Record<string, string>> = ';
  const originals = [prefix + JSON.stringify(previous, null, 2) + ';\r\n', JSON.stringify(automatic, null, 2) + '\n', JSON.stringify(previous, null, 2) + '\n'].map(value => Buffer.from(value));
  const reset = () => Promise.all(files.map((file, position) => writeFile(file, originals[position])));
  await reset();
  const sync = path.join(mcp, 'scripts/sync-website-themes.mjs');
  await writeFile(sync, `import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { themeConsolidations } from '../src/theme-consolidations.ts';
const themes = JSON.parse(await readFile(new URL('../../eidova-website/src/catalog-themes.json', import.meta.url), 'utf8'));
await writeFile(path.join(process.argv[2], 'src/catalog-themes.json'), JSON.stringify(Object.fromEntries(Object.entries(themes).filter(([id]) => !Object.hasOwn(themeConsolidations, id)))) + '\\n');
await writeFile(path.join(process.argv[2], 'src/theme-consolidations.json'), JSON.stringify(themeConsolidations) + '\\n');
`);
  const run = () => promisify(execFile)(process.execPath, [cli, '--apply'], { cwd: website });
  const applied = JSON.parse((await run()).stdout);
  const redirects = { alpha: 'beta', older: 'beta', previous: 'beta' };
  assert.equal(applied.newRetirements, 1, 'Apply retires the proven fixture alias');
  assert.equal(applied.selectableAfter, 2);
  assert.deepEqual(JSON.parse(await readFile(files[1], 'utf8')), { beta: automatic.beta, gamma: automatic.gamma }, 'Apply preserves surviving themes exactly');
  assert.deepEqual(JSON.parse(await readFile(files[2], 'utf8')), redirects, 'Apply flattens all old redirects');
  assert.equal(await readFile(files[0], 'utf8'), prefix + JSON.stringify(redirects, null, 2) + ';\n', 'Apply updates the authoritative policy');

  await reset();
  await writeFile(sync, `import { writeFile } from 'node:fs/promises';
import path from 'node:path';
await writeFile(path.join(process.argv[2], 'src/catalog-themes.json'), '{"partial":true}');
throw new Error('Fixture generator failure');
`);
  await assert.rejects(run, error => error.code === 1 && /Fixture generator failure/.test(error.stderr));
  for (const [position, file] of files.entries()) assert.deepEqual(await readFile(file), originals[position], 'Generator failure restores exact original bytes');

  const unexpectedPolicy = Buffer.concat([originals[0], Buffer.from('export const preserveThis = true;\n')]);
  await writeFile(files[0], unexpectedPolicy);
  await assert.rejects(run, error => error.code === 1 && /Unrecognized consolidation policy body or trailing content/.test(error.stderr));
  assert.deepEqual(await readFile(files[0]), unexpectedPolicy, 'Unexpected trailing policy content is preserved');
  for (const position of [1, 2]) assert.deepEqual(await readFile(files[position]), originals[position], 'Rejected policy leaves snapshots unchanged');
} finally {
  assert.equal(path.dirname(path.resolve(workspace)), temporaryRoot, 'Refusing cleanup outside the temporary root');
  await rm(workspace, { recursive: true, force: true });
}

console.log(JSON.stringify({ themes: Object.keys(catalog).length, qualifyingPairs: index.pairs.length, exactGroups: index.exactGroups.length, duplicateAliases: index.exactGroups.reduce((count, group) => count + group.ids.length - 1, 0), buildMilliseconds, closestNonidentical: index.pairs.filter(pair => !pair.exact).slice(0, 15).map(pair => ({ a: catalog[pair.a].title, b: catalog[pair.b].title, score: pair.score })), exact: index.exactGroups.map(group => group.ids.map(id => catalog[id].title)) }, null, 2));
