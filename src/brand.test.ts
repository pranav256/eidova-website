import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import brand from './brand.json';
import { contentMetadata, mcpEndpoint, siteOrigin } from './migration/metadata';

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
