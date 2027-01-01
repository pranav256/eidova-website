'use client';

import { useState } from 'react';
import { Button } from '../components/ui/button';
import { CopyButton } from '../components/CopyButton';
import { useHydrated } from '../lib/use-hydrated';
import brand from '../brand.json';

export function Setup({ endpoint }: { endpoint: string }) {
  const clients = [
    { name: 'Codex', instructions: 'Run this command in your terminal.', value: `codex mcp add ${brand.slug} --url ${endpoint}`, copy: 'Copy Codex command' },
    { name: 'Claude Code', instructions: 'Run this command in your terminal.', value: `claude mcp add --transport http ${brand.slug} ${endpoint}`, copy: 'Copy Claude Code command' },
    { name: 'OpenCode', instructions: 'Merge this configuration into opencode.json(c). Check the connection with opencode mcp list.', value: JSON.stringify({ $schema: 'https://opencode.ai/config.json', mcp: { servers: { [brand.slug]: { type: 'remote', url: endpoint } } } }, null, 2), copy: 'Copy OpenCode configuration' },
    { name: 'Cursor', instructions: 'Save this configuration in .cursor/mcp.json.', value: JSON.stringify({ mcpServers: { [brand.slug]: { url: endpoint } } }, null, 2), copy: 'Copy Cursor configuration' },
    { name: 'VS Code', instructions: 'Save this configuration in .vscode/mcp.json.', value: JSON.stringify({ servers: { [brand.slug]: { type: 'http', url: endpoint } } }, null, 2), copy: 'Copy VS Code configuration' },
    { name: 'Server URL', instructions: 'Choose HTTP (sometimes called Streamable HTTP) in your client and paste this URL.', value: endpoint, copy: 'Copy server URL' },
  ];
  const [clientIndex, setClientIndex] = useState(0);
  const hydrated = useHydrated();
  const client = clients[clientIndex];
  return <div className="docs-command quick-start migration-setup">
    <fieldset className="quick-start-clients" disabled={!hydrated}>
      <legend className="sr-only">Client</legend>
      <div>{clients.map((option, index) => (
        <Button key={option.name} type="button" variant="ghost" aria-pressed={clientIndex === index} onClick={() => setClientIndex(index)}>
          {option.name}
        </Button>
      ))}</div>
    </fieldset>
    <p className="quick-start-instructions" aria-live="polite">{client.instructions}</p>
    <pre tabIndex={0} aria-label={client.name + ' setup'}><code>{client.value}</code></pre>
    <CopyButton key={client.name} value={client.value}>{client.copy}</CopyButton>
    <noscript><p>Enable JavaScript to change the client selection, or use the <a href="/llms.txt">downloadable client configurations</a>.</p></noscript>
  </div>;
}
