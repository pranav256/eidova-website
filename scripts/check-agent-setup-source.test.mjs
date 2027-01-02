import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');

test('OpenCode consumer downloads use the current V2 HTTP and stdio contracts', async () => {
  const remote = JSON.parse(await read('public/mcp-config/opencode.json'));
  const local = JSON.parse(await read('public/mcp-config/opencode-stdio.json'));
  assert.equal(remote.$schema, 'https://opencode.ai/config.json');
  assert.equal(local.$schema, remote.$schema);
  assert.deepEqual(remote.mcp, { servers: { artulo: { type: 'remote', url: 'https://artulo.129.225.71.234.sslip.io/mcp' } } });
  assert.deepEqual(local.mcp, { servers: { artulo: { type: 'local', command: ['node', 'C:/path/to/artulo client/node_modules/artulo-mcp/dist/stdio.js'] } } });
  await assert.rejects(read('public/mcp-config/opencode-v1-stdio.json'), { code: 'ENOENT' });
});

test('the visible OpenCode setup option uses the same V2 nesting and selected endpoint', async () => {
  const source = await read('src/migration/Setup.client.tsx');
  const option = source.match(/\{ name: 'OpenCode',[\s\S]*?copy: 'Copy OpenCode configuration' \}/)?.[0];
  assert.ok(option, 'OpenCode must be a visible client choice with its own copy action.');
  assert.match(option, /opencode\.json\(c\)/);
  assert.match(option, /\$schema: 'https:\/\/opencode\.ai\/config\.json'/);
  assert.ok(option.includes("mcp: { servers: { [brand.slug]: { type: 'remote', url: endpoint } } }"));
  assert.doesNotMatch(option, /enabled\s*:|V1|1\.19\.6/);
  assert.match(source, /aria-pressed=\{clientIndex === index\}/);
  const review = await read('scripts/review-redesign.mjs');
  assert.ok(review.includes("JSON.parse(await readFile('src/brand.json', 'utf8'))"));
  assert.ok(review.includes('.mcp.servers[brand.slug].url'));
});

test('consumer discovery links to current OpenCode assets and setup preserves original instructions', async () => {
  const index = await read('public/llms.txt');
  assert.ok(index.includes('/mcp-config/opencode.json'));
  assert.ok(index.includes('/mcp-config/opencode-stdio.json'));
  assert.ok(!index.includes('opencode-v1'));
  const instructions = await read('public/AGENTS.md');
  assert.match(instructions, /Merge these instructions/);
  assert.match(instructions, /does not configure an MCP connection/);
});

test('the public tool count and manual directory share complete unique metadata', async () => {
  const data = JSON.parse(await read('src/showcase-data.json'));
  assert.equal(data.publicTools, data.tools.length);
  assert.equal(new Set(data.tools.map(tool => tool.name)).size, data.tools.length);
  const workflow = data.tools.find(tool => tool.name === 'get-design-workflow');
  assert.ok(workflow, 'The source-registered connected workflow must appear in the website manual.');
  assert.deepEqual(workflow.parameters.find(parameter => parameter.name === 'phase').choices, ['brief', 'direction', 'composition', 'typography-materials', 'assets', 'implementation', 'critique', 'repair', 'verification']);
  assert.match(workflow.description, /every pass requires an artifact label/i);
  const review = data.tools.find(tool => tool.name === 'review-ui-code');
  for (const name of ['limit', 'offset', 'reviewId']) {
    assert.ok(review.parameters.some(parameter => parameter.name === name && !parameter.required), `Missing optional review parameter ${name}`);
  }
  assert.ok(!data.tools.some(tool => tool.name === 'set-team-rules'), 'Owner-only tools do not belong in the public website count.');
});
