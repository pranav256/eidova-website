import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeLineEndings } from './verification-config.mjs';
import { elements, visibleText } from './overhaul-public-contracts.mjs';
import { canonicalOrigin, inspectRoute, requestWebsite, requireNextProduction } from './check-metadata.mjs';

const runtime = await requireNextProduction();
const endpoint = 'https://eidova.129.225.71.234.sslip.io/mcp';
const downloads = [];
async function publicFile(path) {
  const actual = await requestWebsite(path, { accept: '*/*' });
  const expected = await readFile(new URL('../public' + path, import.meta.url));
  assert.deepEqual(actual.bytes, expected, `${path}: served bytes differ from the maintained setup asset.`);
  downloads.push(path);
  return actual;
}
for (const [file, key, type] of [
  ['claude-code.json', 'mcpServers', 'http'],
  ['cursor.json', 'mcpServers', undefined],
  ['vscode.json', 'servers', 'http'],
]) {
  const { text } = await publicFile('/mcp-config/' + file);
  const config = JSON.parse(text);
  assert.deepEqual(config[key].eidova, type ? { type, url: endpoint } : { url: endpoint });
}
assert.equal(normalizeLineEndings((await publicFile('/mcp-config/codex.toml')).text), `[mcp_servers.eidova]\nurl = "${endpoint}"\n`);
const openCode = JSON.parse((await publicFile('/mcp-config/opencode.json')).text);
assert.equal(openCode.$schema, 'https://opencode.ai/config.json');
assert.deepEqual(openCode.mcp, { servers: { eidova: { type: 'remote', url: endpoint } } }, 'OpenCode V2 servers must be nested under mcp.servers.');
const openCodeLocal = JSON.parse((await publicFile('/mcp-config/opencode-stdio.json')).text);
assert.equal(openCodeLocal.$schema, 'https://opencode.ai/config.json');
assert.deepEqual(openCodeLocal.mcp, { servers: { eidova: { type: 'local', command: ['node', 'C:/path/to/eidova client/node_modules/eidova-mcp/dist/stdio.js'] } } });
assert.ok(!('enabled' in openCodeLocal.mcp.servers.eidova), 'The current OpenCode setup must not publish deprecated enabled.');
const claudeLocal = JSON.parse((await publicFile('/mcp-config/claude-code-stdio.json')).text);
assert.deepEqual(claudeLocal.mcpServers.eidova, { type: 'stdio', command: 'node', args: ['C:/path/to/eidova client/node_modules/eidova-mcp/dist/stdio.js'] });
const codexLocal = normalizeLineEndings((await publicFile('/mcp-config/codex-stdio.toml')).text);
assert.match(codexLocal, /\[mcp_servers\.eidova\]\ncommand = "node"\nargs = \["C:\/path\/to\/eidova client\/node_modules\/eidova-mcp\/dist\/stdio\.js"\]\n$/);
const instructions = (await publicFile('/AGENTS.md')).text;
assert.match(instructions, /Merge these instructions/);
assert.match(instructions, /does not configure an MCP connection/);
const index = (await publicFile('/llms.txt')).text;
assert.ok(index.includes('/mcp-config/opencode.json'));
assert.ok(index.includes('/mcp-config/opencode-stdio.json'));
assert.ok(!index.includes('opencode-v1'), 'Only the current OpenCode interface belongs in consumer setup.');
for (const match of index.matchAll(/\]\(https:\/\/eidova\.129\.225\.71\.234\.sslip\.io([^)]*)\)/g)) {
  const url = new URL(match[1], canonicalOrigin);
  // The same-origin MCP endpoint is checked as a transport below.
  if (url.pathname !== '/mcp') await requestWebsite(url.pathname + url.search, { accept: '*/*' });
}
const formerWebsiteHost = ['open', 'design', 'website'].join('-') + '.vercel.app';
for (const route of ['/', '/playground', '/docs', '/resources', '/setup', '/themes']) {
  const page = await inspectRoute(route, route);
  assert.ok(!page.text.includes(`https://${formerWebsiteHost}`));
}
const setup = await inspectRoute('/setup', '/setup');
for (const name of ['Codex', 'Claude Code', 'OpenCode', 'Cursor', 'VS Code', 'Server URL']) assert.ok(visibleText(setup.text).includes(name), `${name}: setup choice missing from rendered HTML.`);
const starter = elements(setup.text, 'a').find(link => link.href === '/llms.txt');
assert.ok(starter, 'Client downloads need an ordinary setup link.');
const registry = await requestWebsite('/server.json', { accept: 'application/json' });
assert.match(registry.response.headers.get('content-type') || '', /application\/json/i);
assert.ok(JSON.stringify(JSON.parse(registry.text)).includes('eidova'), 'Registry metadata must identify Eidova.');
const mcp = await fetch(new URL('/mcp', runtime.origin), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000), redirect: 'manual' });
assert.ok([400, 405, 406].includes(mcp.status), '/mcp must reach the MCP transport instead of an HTML page.');
assert.match(mcp.headers.get('content-type') || '', /application\/json/i);
for (const route of ['/mcp/full', '/mcp-config/opencode-v1-stdio.json', '/api/showcase/mcp', '/studio', '/showcase']) await requestWebsite(route, { status: 404 });
for (const route of ['/playground/', '/docs/', '/resources/']) {
  const response = await fetch(new URL(route, runtime.origin), { signal: AbortSignal.timeout(15000), redirect: 'manual' });
  assert.ok([307, 308].includes(response.status), `${route}: expected native trailing-slash normalization.`);
  assert.equal(new URL(response.headers.get('location'), runtime.origin).pathname, route.slice(0, -1));
}
console.log(JSON.stringify({ origin: runtime.origin, buildId: runtime.buildId, setupDownloads: downloads.length, status: 'passed', scope: 'Live production HTML, exact setup bytes, current client shapes, native routing and MCP proxy identity. No client inference or rendered-browser approval.' }));
