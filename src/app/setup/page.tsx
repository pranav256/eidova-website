import { PageFrame } from '../../migration/PageFrame';
import { Setup } from '../../migration/Setup.client';
import { ThemeNavigationLink } from '../../site-theme/ThemeNavigation';
import { contentMetadata, mcpEndpoint, mcpRepository, type SearchParams } from '../../migration/metadata';

export const metadata = contentMetadata('Connect your agent', 'Connect Codex, Claude Code, Cursor, VS Code or another MCP client to Eidova. Setup commands, configuration downloads and troubleshooting.', '/setup');

export default async function SetupPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  return <PageFrame page="setup" searchParams={params}
    hero={<header className="migration-heading"><p className="site-eyebrow">Eidova / Setup</p><h1>Connect your agent.</h1><p>Connect your coding client to Eidova’s design library, source files and review tools.</p></header>}
    primary={<section className="migration-section" id="quick-start"><h2>Choose your client</h2><Setup endpoint={mcpEndpoint} /><div className="migration-reading"><p>In a new chat, ask your agent to use Eidova. It builds and previews in your project.</p><p>No private key is needed. Keep source licenses with adapted work.</p><a href="/llms.txt">Client configurations and instructions</a></div></section>}
    secondary={<section className="migration-section migration-reading"><h2>Check the connection</h2><p>Ask your agent to list the connected Eidova tools, find one theme and read its complete source. If the connection fails, confirm the server address and restart your client.</p><a href={mcpRepository + '/blob/main/docs/CLIENTS.md'}>Client setup and troubleshooting</a><ThemeNavigationLink searchParams={params} href="/docs#workflow">Continue with the website workflow</ThemeNavigationLink></section>}
  />;
}
