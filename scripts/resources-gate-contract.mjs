import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { requireNextProduction, inspectPublicHtml } from './overhaul-public-contracts.mjs';

export async function resourcesPreflight(origin) {
  const identity = await requireNextProduction({ origin });
  const health = await fetch(new URL('/api/health', origin), { signal: AbortSignal.timeout(10000) });
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok', application: 'eidova-website', framework: 'nextjs' });
  const response = await fetch(new URL('/resources', origin), { signal: AbortSignal.timeout(10000) });
  assert.equal(response.status, 200);
  const html = await response.text();
  const canonical = new URL('/resources', process.env.WEBSITE_EXPECTED_CANONICAL_ORIGIN || 'https://artulo.129.225.71.234.sslip.io').href;
  assert.deepEqual(inspectPublicHtml(html, new URL('/resources', origin), { canonical }).failures, []);
  return { ...identity, html };
}

export function assertResourceBytes(bytes, file) {
  assert.equal(bytes.length, file.bytes, `${file.path}: exact download length`);
  assert.match(file.sha256 || '', /^[a-f0-9]{64}$/, `${file.path}: authoritative manifest digest required`);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256, `${file.path}: exact source digest`);
}

export function assertOpaquePreview(response) {
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') || '', /^text\/html/i);
  const policy = response.headers.get('content-security-policy') || '';
  assert.match(policy, /(?:^|;)\s*sandbox\s+allow-scripts(?:\s|;|$)/);
  assert.doesNotMatch(policy, /allow-same-origin/);
  assert.match(policy, /connect-src\s+'none'/);
}
