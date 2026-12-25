import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resourceEntries, resourceHref, resourceResults } from './resource-data';

test('all and oversized limits expose the complete directory in bounded pages', () => {
  const first = resourceResults({ limit: 'all' });
  assert.equal(first.entries.length, 48);
  assert.deepEqual(resourceResults({ limit: '999999' }).entries, first.entries);
  const packages = [];
  for (let page = 1; page <= first.pageCount; page++) {
    const result = resourceResults({ limit: 'all', page: String(page) });
    assert.ok(result.entries.length > 0 && result.entries.length <= 48);
    assert.equal(result.canonical, resourceHref('', 'all', 'all', page));
    packages.push(...result.entries.flat());
  }
  assert.equal(packages.length, resourceEntries.length);
  assert.deepEqual(new Set(packages), new Set(resourceEntries));
  assert.equal(resourceResults({ limit: 'all', page: '99999' }).page, first.pageCount);
});

test('progressive expansion retains filters and a new search finds off-page packages', () => {
  const first = resourceResults({ q: 'website', kind: 'website-themes' });
  assert.equal(first.selected, null);
  assert.equal(first.entries.length, 16);
  assert.equal(first.more, '/resources?q=website&kind=website-themes&limit=32');
  const second = resourceResults({ q: 'website', kind: 'website-themes', limit: '32' });
  assert.equal(second.entries.length, 32);
  assert.deepEqual(second.entries.slice(0, 16), first.entries);
  const last = resourceEntries.at(-1)!;
  const linked = resourceResults({ limit: 'all', resource: last.id, 'resource-kind': last.kind });
  assert.equal(linked.selected, last);
  assert.ok(!linked.entries.flat().includes(last));
  assert.ok(resourceResults({ q: last.id }).entries.flat().includes(last));
});
