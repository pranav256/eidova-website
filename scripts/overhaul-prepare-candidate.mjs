import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { candidateScenarios, validateScenarios } from './overhaul-scenario-contract.mjs';

assert.ok(process.env.OVERHAUL_EVIDENCE_DIR, 'Set an owned evidence output directory.');
const ids = (process.env.OVERHAUL_THEME_IDS || 'artistic,doodle,dithered').split(',');
assert.ok(process.env.OVERHAUL_CANDIDATE_PINS, 'Set OVERHAUL_CANDIDATE_PINS to explicit frozen build/index/selectedSourceRevisions JSON.');
assert.ok(!process.env.OVERHAUL_SOURCE_VALIDATION, 'Candidate execution requires generated immutable sources; authored-only source validation is not a frozen candidate.');
const pin = JSON.parse(await readFile(process.env.OVERHAUL_CANDIDATE_PINS, 'utf8'));
assert.equal((await readFile(resolve('.next/BUILD_ID'), 'utf8')).trim(), pin.buildId, 'Frozen disk build changed or is stale.');
const index = JSON.parse(await readFile(resolve('public/theme-assets/index.json'), 'utf8'));
const config = candidateScenarios(index, ids, pin);
validateScenarios(config);
const output = resolve(process.env.OVERHAUL_EVIDENCE_DIR, 'candidate-scenarios.json');
await mkdir(process.env.OVERHAUL_EVIDENCE_DIR, { recursive: true });
await writeFile(output, JSON.stringify(config, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ output, scenarios: config.scenarios.length, routes: config.routes.length, revisions: config.selectedSourceRevisions }));
