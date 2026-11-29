import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const { tools } = JSON.parse(await readFile(new URL('../src/showcase-data.json', import.meta.url), 'utf8'));
const themes = JSON.parse(await readFile(new URL('../src/catalog-themes.json', import.meta.url), 'utf8'));

for (const [surface, pattern] of [
  ['search description', /<meta name="description" content="([^"]*)"/],
  ['Open Graph description', /<meta property="og:description" content="([^"]*)"/],
  ['Twitter description', /<meta name="twitter:description" content="([^"]*)"/],
  ['no-script fallback', /<noscript>([\s\S]*?)<\/noscript>/],
]) {
  test(`Homepage ${surface} describes the agent tools and current catalog`, () => {
    const content = html.match(pattern)?.[1] ?? '';
    assert.ok(content.includes(tools.length + ' MCP tools'));
    assert.ok(content.includes(Object.keys(themes).length + ' approved themes'));
    assert.match(content, /coding agent/i);
    assert.match(content, /playground/i);
  });
}

test('Homepage discovery no longer promotes a showcase', () => {
  assert.match(html, /<title>Eidova — Design tools for coding agents<\/title>/);
  assert.match(html, /href="\/playground"/);
  assert.doesNotMatch(html, /\/showcase|31 themes|229 themes/);
});
