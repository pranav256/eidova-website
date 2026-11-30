import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

for (const [surface, pattern] of [
  ['search description', /<meta name="description" content="([^"]*)"/],
  ['Open Graph description', /<meta property="og:description" content="([^"]*)"/],
  ['Twitter description', /<meta name="twitter:description" content="([^"]*)"/],
  ['no-script fallback', /<noscript>([\s\S]*?)<\/noscript>/],
]) {
  test(`Homepage ${surface} describes website blueprints and the coding agent workflow`, () => {
    const content = html.match(pattern)?.[1] ?? '';
    assert.match(content, /website blueprints/i);
    assert.match(content, /reference research/i);
    assert.match(content, /review tools/i);
    assert.match(content, /coding agent/i);
  });
}

test('Homepage discovery no longer promotes a showcase', () => {
  assert.match(html, /<title>Eidova — Build websites worth looking at<\/title>/);
  assert.match(html, /href="\/playground"/);
  assert.doesNotMatch(html, /\/showcase|31 themes|229 themes/);
});
