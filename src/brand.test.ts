import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import brand from './brand.json';
import { contentMetadata, mcpEndpoint, siteOrigin } from './migration/metadata';
import { resourceEntries } from './migration/resource-data';
import { GET as health } from './app/api/health/route';
import { defaultThemeId, themeSelectionKey } from './lib/theme-selection';

test('Artulo identity uses the approved unchanged artwork and shared metadata', async () => {
  assert.equal(brand.name, 'Artulo');
  assert.equal(siteOrigin, process.env.NEXT_PUBLIC_SITE_URL || brand.website);
  assert.equal(mcpEndpoint, process.env.NEXT_PUBLIC_MCP_URL || brand.website + '/mcp');
  assert.equal(contentMetadata('Docs', 'Design tools', '/docs').openGraph?.siteName, brand.name);
  for (const [asset, expected] of [
    [brand.wordmark, 'a671e04330898e8cb19bf5c43d9422b45e2e14dd208321955c2d5a7a67cfb334'],
    [brand.icon, 'f59527c40372adbd460fb34b8320d0ece1c56d6f5c41a9a9b8a26312ee117769'],
  ]) {
    const bytes = await readFile(new URL('../public' + asset, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected);
  }
  for (const size of [32, 180, 192, 512]) {
    const png = await readFile(new URL('../public/brand/artulo-icon-' + size + '.png', import.meta.url));
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
});

test('catalog names, local setup and website state use the Artulo identity', async () => {
  const websiteThemes = resourceEntries.filter(entry => entry.category === 'Website themes');
  assert.ok(websiteThemes.length > 0);
  for (const entry of websiteThemes) assert.ok(entry.name.startsWith(`${brand.name} `), entry.id);
  assert.equal((await health().json()).application, `${brand.slug}-website`);
  assert.equal(defaultThemeId, `${brand.slug}-default`);
  assert.equal(themeSelectionKey, `${brand.slug}-site-appearance-v1`);
  for (const client of ['claude-code-stdio.json', 'codex-stdio.toml', 'opencode-stdio.json']) {
    const configuration = await readFile(new URL('../public/mcp-config/' + client, import.meta.url), 'utf8');
    assert.ok(configuration.includes(`/node_modules/${brand.slug}-mcp/dist/stdio.js`), client);
  }
});
