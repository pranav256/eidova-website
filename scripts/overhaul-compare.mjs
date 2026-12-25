import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const [baselinePath, candidatePath] = process.argv.slice(2);
assert.ok(baselinePath && candidatePath, 'Usage: node scripts/overhaul-compare.mjs baseline-receipt.json candidate-receipt.json');
assert.ok(process.env.OVERHAUL_EVIDENCE_DIR, 'Set OVERHAUL_EVIDENCE_DIR to your owned evidence directory.');
const [baseline, candidate] = await Promise.all([baselinePath, candidatePath].map(path => readFile(path, 'utf8').then(JSON.parse)));
function summarize(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  const percentile = p => sorted[Math.ceil(sorted.length * p) - 1] ?? null;
  return { samples: sorted.length, median: percentile(0.5), p75: percentile(0.75), min: sorted[0] ?? null, max: sorted.at(-1) ?? null };
}
function grouped(receipt) {
  const groups = new Map();
  function add(key, sample, ms, metrics = {}) {
    if (!groups.has(key)) groups.set(key, { key, passed: [], failed: [], unmeasured: [] });
    const group = groups.get(key);
    if (sample.status === 'passed' && Number.isFinite(ms)) group.passed.push({ ms, ...metrics });
    else if (sample.status === 'unmeasured') group.unmeasured.push(sample.reason);
    else group.failed.push(sample.error || 'Postcondition or timing failed.');
  }
  for (const load of receipt.loads) add(`load:${load.profile}:${load.route}`, load, load.renderedMs, {
    cdpReceivedBytes: load.cdpReceivedBytes, requestCount: load.requestCount,
    jsHeapUsedBytes: load.rendererMetrics?.JSHeapUsedSize, lcpMs: load.state?.lab?.lcpMs, cls: load.state?.lab?.clsSessionWindow });
  for (const interaction of receipt.interactions) for (const step of interaction.samples) add(`interaction:${interaction.profile}:${step.name}`, step, step.elapsedMs,
    { jsHeapUsedBytes: step.sampledJsHeapUsedBytes, rendererTaskDurationMs: step.rendererTaskDurationMs });
  return new Map([...groups].map(([key, value]) => [key, { ...value, durationsMs: summarize(value.passed.map(item => item.ms)),
    bytes: summarize(value.passed.map(item => item.cdpReceivedBytes)),
    requests: summarize(value.passed.map(item => item.requestCount)),
    sampledJsHeapBytes: summarize(value.passed.map(item => item.jsHeapUsedBytes)),
    labLcpMs: summarize(value.passed.map(item => item.lcpMs)),
    labCls: summarize(value.passed.map(item => item.cls)) }]));
}
const mismatches = [];
if (baseline.runtime.browserVersion !== candidate.runtime.browserVersion) mismatches.push('Browser version differs.');
if (baseline.runtime.browserExecutable !== candidate.runtime.browserExecutable) mismatches.push('Browser executable/channel differs.');
if (baseline.runtime.node !== candidate.runtime.node) mismatches.push('Node runtime differs.');
for (const key of ['profiles', 'cache', 'interception', 'method']) if (JSON.stringify(baseline.conditions[key]) !== JSON.stringify(candidate.conditions[key])) mismatches.push('Condition differs: ' + key);
if (baseline.source.buildKind !== 'production' || candidate.source.buildKind !== 'production') mismatches.push('One or both samples lack a documented production build.');
const a = grouped(baseline), b = grouped(candidate);
const groups = [...new Set([...a.keys(), ...b.keys()])].map(key => {
  const before = a.get(key), after = b.get(key);
  const valid = !mismatches.length && before?.durationsMs.samples >= 3 && after?.durationsMs.samples >= 3 && !before.failed.length && !after.failed.length;
  return { key, baseline: before || null, candidate: after || null, comparable: Boolean(valid),
    medianDeltaMs: before?.durationsMs.median != null && after?.durationsMs.median != null ? after.durationsMs.median - before.durationsMs.median : null,
    speedupClaimAllowed: Boolean(valid),
    qualification: valid ? 'Equivalent completed production workflows under recorded lab conditions; field p75 remains unverified.' : 'Descriptive samples only: conditions, repetition count, coverage or failures prevent a qualified speedup claim.' };
});
const report = { schemaVersion: 1, createdAt: new Date().toISOString(), baselinePath: resolve(baselinePath), candidatePath: resolve(candidatePath),
  conditionMismatches: mismatches, hostBaseline: { before: baseline.hostBefore, after: baseline.hostAfter },
  hostCandidate: { before: candidate.hostBefore, after: candidate.hostAfter }, groups,
  fieldP75: { mobile: 'unverified', desktop: 'unverified' },
  catalogSizeIndependence: 'Selected-resource checks are necessary but do not establish scaling independence. Compare frozen builds with different manifest sizes under the same requested listing page and selected theme.',
  interactionScope: 'Successful explicit postconditions and observed Event Timing entries; no Lighthouse TBT/field INP equivalence.' };
const output = resolve(process.env.OVERHAUL_EVIDENCE_DIR, 'comparison.json');
await mkdir(dirname(output), { recursive: true });
await writeFile(output, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ output, groups: groups.length, comparableGroups: groups.filter(group => group.comparable).length, conditionMismatches: mismatches }));
if (groups.some(group => group.candidate?.failed.length)) process.exitCode = 1;
