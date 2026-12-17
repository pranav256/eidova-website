import assert from 'node:assert/strict';
import { test } from 'node:test';
import resources from '../resource-catalog.json';
import palettes from '../catalog-themes.json';
import generated from '../generated/theme-catalog.json';
import { mergeGeneratedThemes } from './generated';
import { getRetainedThemes } from './retained';
import { paginateThemes, parseThemeFilters, themeDetailHref, themeListingHref, THEME_PAGE_SIZE } from './model';

const records = getRetainedThemes();

test('every original website and palette identity appears exactly once across ordinary catalog pages', () => {
  const expected = new Set([
    ...resources.entries.filter(entry => entry.category === 'Website themes' || entry.category === 'Draft website themes').map(entry => entry.id),
    ...Object.keys(palettes),
  ]);
  assert.equal(expected.size, 452);
  assert.equal(records.length, 452);
  const first = paginateThemes(records);
  assert.deepEqual(first.counts, { website: 391, system: 61 });
  assert.equal(first.items.length, THEME_PAGE_SIZE);
  const visited = Array.from({ length: first.pageCount }, (_, index) => paginateThemes(records, { page: index + 1 })).flatMap(page => page.items.map(theme => theme.id));
  assert.equal(visited.length, expected.size);
  assert.deepEqual(new Set(visited), expected);
});

test('shared template source identity does not overwrite distinct palette identity', () => {
  const aurora = records.find(theme => theme.id === 'template-html-ppt-aurora');
  const blueprint = records.find(theme => theme.id === 'template-html-ppt-blueprint');
  assert.equal(aurora?.title, 'Aurora');
  assert.equal(blueprint?.title, 'Blueprint');
  assert.equal(aurora?.sourceUri, 'design://eidova/design-templates/html-ppt');
  assert.equal(blueprint?.sourceUri, aurora?.sourceUri);
  assert.match(aurora?.sourceHref ?? '', /resource=html-ppt&resource-kind=design-templates/);
  assert.notEqual(themeDetailHref(aurora!.id), themeDetailHref(blueprint!.id));
  const registry = records.find(theme => theme.id === 'linear-quality');
  assert.equal(registry?.sourceUri, 'design://systems/linear-quality/design.md');
  assert.equal(registry?.fileCount, undefined);
});

test('retained metadata does not manufacture new implementation or rendered evidence', () => {
  for (const theme of records) {
    assert.equal(theme.implementation.status, 'pending', theme.id);
    assert.equal(theme.implementation.rendered, false, theme.id);
    assert.equal(theme.implementation.adapterAvailable, false, theme.id);
    assert.equal(theme.implementation.revision, undefined, theme.id);
    assert.deepEqual(theme.implementation.screenshots, [], theme.id);
    assert.equal(theme.downloadHref, undefined, theme.id);
  }
});

test('registry-only kits expose their actual source index, CSS and component source separately from design guidance', () => {
  const registryIds = ['beam-custom', 'glassmorphic-dark', 'inset-dark', 'linear-quality', 'lumen-dark', 'tv-style'];
  for (const id of registryIds) {
    const theme = records.find(theme => theme.id === id)!;
    assert.equal(theme.resourceKind, 'registry', id);
    assert.equal(theme.sourceHref, `/registry/${id}/all.json`, id);
    assert.equal(theme.designGuideHref, `/api/design-systems/${id}/design.md`, id);
    assert.equal(theme.entrypoint, 'all.json', id);
    assert.ok(theme.provenance.references.some(reference => reference.href === `/registry/${id}/globals.json`), id);
    assert.ok(theme.provenance.references.some(reference => reference.href === `/registry/${id}/button.json`), id);
    assert.equal(theme.previewHref, undefined, id);
    assert.equal(theme.fileCount, undefined, id);
    assert.equal(theme.implementation.status, 'pending', id);
    assert.equal(theme.implementation.adapterAvailable, false, id);
    assert.equal(theme.implementation.rendered, false, id);
  }
});

test('search, source filtering, empty results and out-of-range pages remain bounded', () => {
  const exact = paginateThemes(records, { query: 'recent-i50sj5g' });
  assert.equal(exact.total, 1);
  assert.equal(exact.items[0].id, 'recent-i50sj5g');
  const systems = paginateThemes(records, { kind: 'system', page: 99999 });
  assert.equal(systems.total, 61);
  assert.equal(systems.filters.page, 3);
  assert.equal(systems.items.length, 13);
  assert.ok(systems.items.every(theme => theme.kind === 'system'));
  const empty = paginateThemes(records, { query: 'no-entry-with-this-name-93cb', page: 9 });
  assert.deepEqual([empty.total, empty.first, empty.last, empty.filters.page], [0, 0, 0, 1]);
});

test('original website concepts are searchable without changing category, kind or all-term filtering', () => {
  const current = mergeGeneratedThemes(records, generated);
  for (const [id, query] of [['airbnb', 'Nearbank'], ['ant', 'Spindle Street Makerspace'], ['apple', 'Luma Arc']]) {
    const theme = current.find(theme => theme.id === id)!;
    assert.ok(paginateThemes(current, { query }).items.some(result => result.id === id), query);
    assert.ok(paginateThemes(current, { query: query.toUpperCase(), category: theme.category, kind: theme.kind }).items.some(result => result.id === id), query);
    assert.equal(paginateThemes(current, { query, kind: theme.kind === 'system' ? 'website' : 'system' }).total, 0);
    assert.equal(paginateThemes(current, { query: `${query} no-such-concept-93cb` }).total, 0);
  }
  const theme = current.find(theme => theme.id === 'airbnb')!;
  for (const query of [theme.concept!.audience, theme.concept!.purpose, theme.concept!.primaryAction]) {
    assert.ok(paginateThemes(current, { query }).items.some(result => result.id === theme.id), query);
  }
});

test('non-word search queries do not silently return the full catalog', () => {
  for (const query of ['!!!', '...', '🚀', '  ✨ 🚀  ']) {
    const page = paginateThemes(records, parseThemeFilters({ q: query, page: '19' }));
    assert.deepEqual([page.total, page.first, page.last, page.filters.page], [0, 0, 0, 1], query);
    assert.deepEqual(page.items, [], query);
    assert.equal(page.filters.query, query.trim());
    assert.equal(page.totalCatalog, 452);
  }
  assert.equal(paginateThemes(records, parseThemeFilters({ q: '   ' })).total, 452);
  assert.deepEqual(
    paginateThemes(records, { query: '!! recent-i50sj5g 🚀' }).items.map(theme => theme.id),
    ['recent-i50sj5g'],
  );
});

test('canonical catalog links retain content filters and exclude appearance and arbitrary query parameters', () => {
  const filters = parseThemeFilters({ page: ['2', '3'], q: '  aurora  ', kind: 'system', theme: 'cosmic', mode: 'dark', 'page-theme': 'kami', arbitrary: 'value' });
  assert.equal(themeListingHref(filters), '/themes?q=aurora&kind=system&page=2');
  assert.equal(themeListingHref(parseThemeFilters({ page: '1', theme: 'airbnb' })), '/themes');
  assert.equal(themeListingHref(parseThemeFilters({ page: '-4', kind: 'unknown' })), '/themes');
  assert.equal(themeDetailHref('template-html-ppt-aurora'), '/themes/template-html-ppt-aurora');
});
