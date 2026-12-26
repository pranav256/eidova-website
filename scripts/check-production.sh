#!/usr/bin/env bash
set -euo pipefail

mkdir -p .work/ci
next_pid=

cleanup() {
  result=$?
  trap - EXIT
  if [[ -n "$next_pid" ]] && kill -0 "$next_pid" 2>/dev/null; then
    kill "$next_pid" 2>/dev/null || true
    for attempt in {1..50}; do
      if ! kill -0 "$next_pid" 2>/dev/null; then break; fi
      sleep 0.1
    done
    if kill -0 "$next_pid" 2>/dev/null; then kill -KILL "$next_pid" 2>/dev/null || true; fi
    wait "$next_pid" || true
  fi
  cat .work/ci/next.stdout.log 2>/dev/null || true
  cat .work/ci/next.stderr.log >&2 2>/dev/null || true
  exit "$result"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

export REVIEW_URL=http://127.0.0.1:5512
export WEBSITE_EXPECTED_BUILD_ID="$(cat .next/BUILD_ID)"

node --input-type=module <<'NODE'
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
const declared = JSON.parse(await readFile('package.json', 'utf8')).dependencies.next;
const installed = JSON.parse(await readFile('node_modules/next/package.json', 'utf8')).version;
assert.match(declared, /^\d+\.\d+\.\d+$/);
assert.equal(installed, declared, 'The CI server must use the exact pinned Next installation.');
assert.ok(process.env.WEBSITE_EXPECTED_BUILD_ID && process.env.WEBSITE_EXPECTED_BUILD_ID !== 'development', 'Build before starting production checks.');
const { outputDirectory } = JSON.parse(await readFile('vercel.json', 'utf8'));
assert.equal(outputDirectory, '.next', 'Vercel must read the Next.js build from .next.');
await access(outputDirectory + '/routes-manifest.json');
const probe = createServer();
await new Promise((resolve, reject) => { probe.once('error', reject); probe.listen(5512, '127.0.0.1', resolve); });
await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));
NODE

node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 5512 >.work/ci/next.stdout.log 2>.work/ci/next.stderr.log &
next_pid=$!

node --input-type=module >.work/ci/readiness.json <<'NODE'
import { setTimeout } from 'node:timers/promises';
import { requireNextProduction } from './scripts/check-metadata.mjs';
const deadline = Date.now() + 45000;
let lastFailure;
while (Date.now() < deadline) {
  try {
    const runtime = await requireNextProduction();
    console.log(JSON.stringify({ origin: runtime.origin, buildId: runtime.buildId, status: 'ready' }));
    process.exit(0);
  } catch (error) { lastFailure = error; }
  await setTimeout(300);
}
throw lastFailure || new Error('Next production did not become ready.');
NODE

kill -0 "$next_pid"
npm run test:metadata
kill -0 "$next_pid"
node scripts/check-public-sources.mjs "$@"
kill -0 "$next_pid"
npm run test:agent-setup
kill -0 "$next_pid"
