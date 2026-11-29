import assert from 'node:assert/strict';
import { constants } from 'node:fs';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createThemeSimilarityIndex } from '../src/theme-similarity.ts';

const stableId = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const familyMembers = families => families.flatMap(family => [family.representative, ...family.variants]);

export function planThemeConsolidations(themes) {
  const ids = Object.keys(themes).sort(stableId);
  const originalSource = id => themes[id].sourceUri?.startsWith('design://eidova/design-systems/') ? 1 : 0;
  const preferred = (a, b) => Number(themes[b].source === 'registry') - Number(themes[a].source === 'registry')
    || originalSource(b) - originalSource(a) || stableId(a, b);
  const categoryCounts = new Map();
  for (const theme of Object.values(themes)) categoryCounts.set(theme.category, (categoryCounts.get(theme.category) ?? 0) + 1);
  const index = createThemeSimilarityIndex(Object.fromEntries(ids.map(id => [id, themes[id]])));
  const retirements = {};
  for (const group of index.exactGroups) {
    const implementations = new Map();
    for (const id of group.ids) {
      const source = themes[id].componentSource;
      if (typeof source !== 'string' || !source.trim()) continue;
      implementations.set(source, [...(implementations.get(source) ?? []), id]);
    }
    for (const matches of implementations.values()) {
      const [representative, ...candidates] = matches.sort(preferred);
      for (const id of candidates.reverse()) {
        const theme = themes[id];
        if (theme.source !== 'bundled' || !theme.category?.trim() || categoryCounts.get(theme.category) <= 1) continue;
        assert.ok(index.compare(id, representative)?.exact, id + ': retained theme must match directly');
        retirements[id] = representative;
        categoryCounts.set(theme.category, categoryCounts.get(theme.category) - 1);
      }
    }
  }
  return {
    retirements: Object.fromEntries(Object.entries(retirements).sort(([a], [b]) => stableId(a, b))),
    retainedIds: ids.filter(id => !Object.hasOwn(retirements, id)),
    exactGroups: index.exactGroups.length,
  };
}

async function main() {
  const args = process.argv.slice(2);
  assert.ok(args.length === 0 || args.length === 1 && ['--apply', '--dry-run'].includes(args[0]), 'Usage: node scripts/consolidate-themes.mjs [--apply|--dry-run]');
  const apply = args[0] === '--apply';
  const website = fileURLToPath(new URL('../', import.meta.url));
  const mcp = path.resolve(website, '../eidova-mcp');
  const selectionFile = path.join(mcp, 'content/theme-selection.json');
  const catalogFile = path.join(website, 'src/catalog-themes.json');
  const familiesFile = path.join(website, 'src/design-families.json');
  const syncFile = path.join(mcp, 'scripts/sync-website-themes.mjs');
  const files = [selectionFile, catalogFile, familiesFile];
  const originals = await Promise.all(files.map(file => readFile(file)));
  const [approved, themes, families] = originals.map(bytes => JSON.parse(bytes.toString('utf8')));
  assert.ok(Array.isArray(approved) && approved.every(id => typeof id === 'string') && new Set(approved).size === approved.length, 'Approved theme selection must contain unique IDs');
  assert.deepEqual([...approved].sort(stableId), Object.keys(themes).sort(stableId), 'Website catalog differs from the authoritative approved selection; sync it first');
  assert.deepEqual(familyMembers(families).sort(stableId), [...approved].sort(stableId), 'Live families must cover exactly the approved selection');
  const plan = planThemeConsolidations(themes);
  const report = {
    mode: apply ? 'apply' : 'dry-run',
    selectableBefore: approved.length,
    selectableAfter: plan.retainedIds.length,
    newRetirements: Object.keys(plan.retirements).length,
    exactGroups: plan.exactGroups,
    retirements: plan.retirements,
    criteria: ['Identical effective tokens, complete font stacks and native scheme in both appearances', 'Same nonempty component source; only bundled choices can retire', 'Keep native registry themes and at least one theme in every source category', 'Prefer native themes, original design-system sources, then stable IDs', 'Update the approved selection and live families; preserve original source packages and licenses'],
  };
  if (!apply || report.newRetirements === 0) {
    console.log(JSON.stringify({ ...report, result: apply ? 'No changes needed' : 'No files changed' }, null, 2));
    return;
  }

  await Promise.all(files.map(file => access(file, constants.R_OK | constants.W_OK)));
  await access(syncFile, constants.R_OK);
  const temporaryRoot = path.resolve(tmpdir());
  const staging = await mkdtemp(path.join(temporaryRoot, 'eidova-themes-'));
  const changed = new Set();
  const replace = async (position, content) => {
    assert.ok((await readFile(files[position])).equals(originals[position]), files[position] + ' changed during consolidation; refusing to overwrite');
    changed.add(position);
    await writeFile(files[position], content, 'utf8');
  };
  try {
    await mkdir(path.join(staging, 'src'));
    await replace(0, JSON.stringify(plan.retainedIds, null, 2) + '\n');
    await promisify(execFile)(process.execPath, [syncFile, staging], { cwd: mcp, maxBuffer: 1024 * 1024 });
    const generated = await Promise.all(['catalog-themes.json', 'design-families.json'].map(file => readFile(path.join(staging, 'src', file), 'utf8')));
    assert.deepEqual(JSON.parse(generated[0]), Object.fromEntries(plan.retainedIds.map(id => [id, themes[id]])), 'Regeneration changed retained themes; refresh and review source snapshots first');
    assert.deepEqual(familyMembers(JSON.parse(generated[1])).sort(stableId), plan.retainedIds, 'Generated families must cover exactly the retained themes');
    await replace(1, generated[0]);
    await replace(2, generated[1]);
    assert.deepEqual(JSON.parse(await readFile(selectionFile, 'utf8')), plan.retainedIds);
    assert.deepEqual(JSON.parse(await readFile(catalogFile, 'utf8')), JSON.parse(generated[0]));
    assert.deepEqual(JSON.parse(await readFile(familiesFile, 'utf8')), JSON.parse(generated[1]));
    console.log(JSON.stringify({ ...report, result: 'Applied; source packages and licenses preserved' }, null, 2));
  } catch (error) {
    const restored = await Promise.allSettled([...changed].map(position => writeFile(files[position], originals[position])));
    const failures = restored.filter(result => result.status === 'rejected').map(result => result.reason);
    if (failures.length) throw new AggregateError([error, ...failures], 'Consolidation failed and rollback was incomplete');
    throw error;
  } finally {
    assert.equal(path.dirname(path.resolve(staging)), temporaryRoot, 'Refusing cleanup outside the temporary root');
    await rm(staging, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
