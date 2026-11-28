import assert from 'node:assert/strict';
import { constants } from 'node:fs';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createThemeSimilarityIndex } from '../src/theme-similarity.ts';

const stableId = (a, b) => a < b ? -1 : a > b ? 1 : 0;

function flattenRedirects(redirects, retained) {
  return Object.fromEntries(Object.keys(redirects).sort(stableId).map(id => {
    assert.ok(!retained.has(id), `${id}: a selectable theme cannot also be retired`);
    const visited = new Set([id]);
    let target = redirects[id];
    while (Object.hasOwn(redirects, target)) {
      assert.ok(!visited.has(target), `${id}: consolidation cycle`);
      visited.add(target);
      target = redirects[target];
    }
    assert.ok(typeof target === 'string' && retained.has(target), `${id}: missing retained replacement`);
    return [id, target];
  }));
}

export function planThemeConsolidations(themes, existingRedirects = {}) {
  const ids = Object.keys(themes).sort(stableId);
  const previous = flattenRedirects(existingRedirects, new Set(ids));
  const incoming = new Map();
  for (const target of Object.values(previous)) incoming.set(target, (incoming.get(target) ?? 0) + 1);
  const originalSource = id => themes[id].sourceUri?.startsWith('design://eidova/design-systems/') ? 1 : 0;
  const preferred = (a, b) => Number(themes[b].source === 'registry') - Number(themes[a].source === 'registry')
    || (incoming.get(b) ?? 0) - (incoming.get(a) ?? 0)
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
        assert.ok(index.compare(id, representative)?.exact, `${id}: replacement must match directly`);
        retirements[id] = representative;
        categoryCounts.set(theme.category, categoryCounts.get(theme.category) - 1);
      }
    }
  }
  const retainedIds = ids.filter(id => !Object.hasOwn(retirements, id));
  return {
    retirements: Object.fromEntries(Object.entries(retirements).sort(([a], [b]) => stableId(a, b))),
    redirects: flattenRedirects({ ...previous, ...retirements }, new Set(retainedIds)),
    retainedIds,
    exactGroups: index.exactGroups.length,
  };
}

async function main() {
  const args = process.argv.slice(2);
  assert.ok(args.length === 0 || args.length === 1 && ['--apply', '--dry-run'].includes(args[0]), 'Usage: node scripts/consolidate-themes.mjs [--apply|--dry-run]');
  const apply = args[0] === '--apply';
  const website = fileURLToPath(new URL('../', import.meta.url));
  const mcp = path.resolve(website, '../eidova-mcp');
  const policyFile = path.join(mcp, 'src/theme-consolidations.ts');
  const catalogFile = path.join(website, 'src/catalog-themes.json');
  const redirectsFile = path.join(website, 'src/theme-consolidations.json');
  const syncFile = path.join(mcp, 'scripts/sync-website-themes.mjs');
  const files = [policyFile, catalogFile, redirectsFile];
  const originals = await Promise.all(files.map(file => readFile(file, 'utf8')));
  const { themeConsolidations } = await import(pathToFileURL(policyFile).href);
  const themes = JSON.parse(originals[1]);
  assert.deepEqual(JSON.parse(originals[2]), themeConsolidations, 'Website consolidation snapshot differs from the authoritative MCP policy; sync it first');
  const plan = planThemeConsolidations(themes, themeConsolidations);
  const report = {
    mode: apply ? 'apply' : 'dry-run',
    selectableBefore: Object.keys(themes).length,
    selectableAfter: plan.retainedIds.length,
    previouslyRetired: Object.keys(themeConsolidations).length,
    newRetirements: Object.keys(plan.retirements).length,
    exactGroups: plan.exactGroups,
    retirements: plan.retirements,
    criteria: ['Identical effective tokens, complete font stacks and native scheme in both appearances', 'Same nonempty component source; only bundled choices can retire', 'Keep native registry themes and at least one theme in every source category', 'Prefer native themes, existing canonical targets, original design-system sources, then stable IDs', 'Keep original source packages and licenses; redirect old IDs directly to retained themes'],
  };
  if (!apply || report.newRetirements === 0) {
    console.log(JSON.stringify({ ...report, result: apply ? 'No changes needed' : 'No files changed' }, null, 2));
    return;
  }

  await Promise.all(files.map(file => access(file, constants.R_OK | constants.W_OK)));
  await access(syncFile, constants.R_OK);
  const prefix = 'export const themeConsolidations: Readonly<Record<string, string>> = ';
  const policyStart = originals[0].indexOf(prefix);
  assert.ok(policyStart >= 0, 'Unrecognized consolidation policy format');
  const policyBody = originals[0].slice(policyStart + prefix.length).trim();
  assert.ok(policyBody.endsWith(';'), 'Unrecognized consolidation policy body or trailing content');
  try {
    assert.deepEqual(JSON.parse(policyBody.slice(0, -1)), themeConsolidations);
  } catch (error) {
    throw new Error('Unrecognized consolidation policy body or trailing content', { cause: error });
  }
  const policy = originals[0].slice(0, policyStart + prefix.length) + JSON.stringify(plan.redirects, null, 2) + ';\n';
  const temporaryRoot = path.resolve(tmpdir());
  const staging = await mkdtemp(path.join(temporaryRoot, 'eidova-themes-'));
  const changed = new Set();
  const replace = async (position, content) => {
    assert.equal(await readFile(files[position], 'utf8'), originals[position], `${files[position]} changed during consolidation; refusing to overwrite`);
    changed.add(position);
    await writeFile(files[position], content, 'utf8');
  };
  try {
    await mkdir(path.join(staging, 'src'));
    await replace(0, policy);
    await promisify(execFile)(process.execPath, [syncFile, staging], { cwd: mcp, maxBuffer: 1024 * 1024 });
    const generated = await Promise.all(['catalog-themes.json', 'theme-consolidations.json'].map(file => readFile(path.join(staging, 'src', file), 'utf8')));
    assert.deepEqual(JSON.parse(generated[0]), Object.fromEntries(plan.retainedIds.map(id => [id, themes[id]])), 'Regeneration changed retained themes; refresh and review source snapshots first');
    assert.deepEqual(JSON.parse(generated[1]), plan.redirects, 'Generated redirects differ from the consolidation plan');
    await replace(1, generated[0]);
    await replace(2, generated[1]);
    assert.deepEqual(JSON.parse(await readFile(redirectsFile, 'utf8')), plan.redirects);
    assert.deepEqual(JSON.parse(await readFile(catalogFile, 'utf8')), JSON.parse(generated[0]));
    console.log(JSON.stringify({ ...report, result: 'Applied; source packages and licenses preserved' }, null, 2));
  } catch (error) {
    const restored = await Promise.allSettled([...changed].map(position => writeFile(files[position], originals[position], 'utf8')));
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
