import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import brand from '../src/brand.json' with { type: 'json' };
import { syncBrand } from './sync-brand.mjs';

const root = new URL('../', import.meta.url);

test('website display name and logo have one configuration source', async () => {
  const repeated = [];
  async function inspect(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directory);
      if (entry.isDirectory()) await inspect(file);
      else if (['.ts', '.tsx', '.js', '.css'].includes(extname(entry.name)) && !entry.name.includes('.test.')) {
        const source = await readFile(file, 'utf8');
        if (source.replaceAll(brand.name + 'StagedFont', '').includes(brand.name) || source.includes(brand.logo)) repeated.push(file.pathname);
      }
    }
  }
  await inspect(new URL('src/', root));
  assert.deepEqual(repeated, []);
  assert.ok(brand.logo.startsWith('/') && !brand.logo.includes('..'));
  assert.ok(['.svg', '.png', '.webp'].includes(extname(brand.logo)));
  assert.ok((await readFile(new URL('public' + brand.logo, root))).length > 0);
});

test('metadata follows an alternate display name without changing protocol identities', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'eidova-brand-metadata-'));
  try {
    const source = await readFile(new URL('src/migration/metadata.ts', root), 'utf8');
    await writeFile(join(directory, 'brand.json'), JSON.stringify({ ...brand, name: 'North & South' }));
    await writeFile(join(directory, 'metadata.mts'), source.replace("'../brand.json'", "'./brand.json'"));
    const { contentMetadata } = await import(pathToFileURL(join(directory, 'metadata.mts')).href);
    const metadata = contentMetadata('Components', 'Components for a project.', '/components');
    assert.equal(metadata.openGraph.siteName, 'North & South');
    assert.deepEqual(metadata.openGraph.images, [brand.socialImage]);
    assert.deepEqual(metadata.twitter.images, [brand.socialImage]);
    assert.equal(metadata.alternates.canonical, '/components');
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('consumer instruction files are generated from the current brand config', async () => {
  for (const [template, output] of [['agents.txt', 'AGENTS.md'], ['llms.txt', 'llms.txt']]) {
    const source = await readFile(new URL('src/brand/' + template, root), 'utf8');
    assert.ok(source.includes('{{name}}'));
    assert.equal(await readFile(new URL('public/' + output, root), 'utf8'), source.replaceAll('{{name}}', brand.name));
  }
});

test('brand generation supports consecutive renames and rejects invalid names before writing', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'eidova-brand-'));
  try {
    await mkdir(join(directory, 'src/brand'), { recursive: true });
    await mkdir(join(directory, 'public'));
    await writeFile(join(directory, 'public/mark.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    for (const file of ['agents.txt', 'llms.txt']) await writeFile(join(directory, 'src/brand', file), '{{name}} / {{name}}');
    for (const name of ['North & South', 'Another Name']) {
      await syncBrand(directory, { name, logo: '/mark.svg' });
      for (const file of ['AGENTS.md', 'llms.txt']) assert.equal(await readFile(join(directory, 'public', file), 'utf8'), name + ' / ' + name);
    }
    await assert.rejects(syncBrand(directory, { name: String.fromCharCode(10) }), /single nonempty line/);
    assert.equal(await readFile(join(directory, 'public/llms.txt'), 'utf8'), 'Another Name / Another Name');
  } finally { await rm(directory, { recursive: true, force: true }); }
});
