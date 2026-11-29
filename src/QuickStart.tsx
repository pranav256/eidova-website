import { useId, useState } from 'react';
import { CopyButton } from './components/CopyButton';
import './quick-start.css';

const endpoint = (import.meta.env.VITE_MCP_URL || 'https://eidova-mcp.vercel.app/mcp').replace(/\/$/, '');
const clients = [
  { name: 'Codex', instructions: 'Run this command in your terminal.', value: `codex mcp add eidova --url ${endpoint}`, copy: 'Copy Codex command' },
  { name: 'Claude Code', instructions: 'Run this command in your terminal.', value: `claude mcp add --transport http eidova ${endpoint}`, copy: 'Copy Claude Code command' },
  { name: 'Cursor', instructions: 'Save this configuration in .cursor/mcp.json.', value: JSON.stringify({ mcpServers: { eidova: { url: endpoint } } }, null, 2), copy: 'Copy Cursor configuration' },
  { name: 'VS Code', instructions: 'Save this configuration in .vscode/mcp.json.', value: JSON.stringify({ servers: { eidova: { type: 'http', url: endpoint } } }, null, 2), copy: 'Copy VS Code configuration' },
  { name: 'Server URL', instructions: 'Choose Streamable HTTP in your MCP client.', value: endpoint, copy: 'Copy server URL' },
] as const;

export function QuickStart() {
  const clientId = useId();
  const [clientIndex, setClientIndex] = useState(0);
  const client = clients[clientIndex];

  return <div className="docs-command quick-start">
    <fieldset className="quick-start-clients"><legend>Client</legend><div className="quick-start-options">{clients.map((option, index) => <label className="quick-start-option" key={option.name}><input className="sr-only" type="radio" name={clientId} value={index} checked={clientIndex === index} onChange={() => setClientIndex(index)}/><span>{option.name}</span></label>)}</div></fieldset>
    <p className="quick-start-instructions">{client.instructions}</p><pre tabIndex={0} aria-label={client.name + ' setup'}><code>{client.value}</code></pre><CopyButton value={client.value}>{client.copy}</CopyButton>
  </div>;
}
