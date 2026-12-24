import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createThemeSimilarityIndex, themeSimilarityWeights } from '../src/theme-similarity.ts';

const catalog = JSON.parse(await readFile('src/catalog-themes.json', 'utf8'));
const started = performance.now();
const index = createThemeSimilarityIndex(catalog);
const buildMilliseconds = Math.round(performance.now() - started);
assert.equal(Object.values(themeSimilarityWeights).reduce((a, b) => a + b, 0), 100);
assert.equal(index.exactGroups.length, 0, 'The curated catalog has no identical themes');
assert.equal(index.exactOwner('artistic'), 'artistic');
assert.equal(index.exactOwner('warm-editorial'), undefined, 'Unapproved themes are absent from comparisons');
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

console.log(JSON.stringify({ themes: Object.keys(catalog).length, qualifyingPairs: index.pairs.length, exactGroups: index.exactGroups.length, duplicateAliases: index.exactGroups.reduce((count, group) => count + group.ids.length - 1, 0), buildMilliseconds, closestNonidentical: index.pairs.filter(pair => !pair.exact).slice(0, 15).map(pair => ({ a: catalog[pair.a].title, b: catalog[pair.b].title, score: pair.score })), exact: index.exactGroups.map(group => group.ids.map(id => catalog[id].title)) }, null, 2));
