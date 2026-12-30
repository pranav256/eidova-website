import brand from '../../brand.json';
import { PageFrame } from '../../migration/PageFrame';
import { Setup } from '../../migration/Setup.client';
import { ThemeNavigationLink } from '../../site-theme/ThemeNavigation';
import { contentMetadata, mcpEndpoint, mcpRepository, type SearchParams } from '../../migration/metadata';
import '../../docs.css';

export const metadata = contentMetadata('Connect your agent', `Connect Codex, Claude Code, Cursor, VS Code or another MCP client to ${brand.name}. Setup commands, configuration downloads and troubleshooting.`, '/setup');

export default async function SetupPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  return <PageFrame page="setup" searchParams={params}
    hero={<header className="docs-heading">
      <div><p className="docs-eyebrow">{brand.name} / Setup</p><h1>Connect your agent.</h1></div>
      <p>One MCP connection gives your coding agent access to {brand.name}’s design library, source files and review tools. You don’t need a private key.</p>
    </header>}
    primary={<section className="setup-step" id="quick-start">
      <h2><span aria-hidden="true">01</span>Choose your client</h2>
      <div>
        <Setup endpoint={mcpEndpoint} />
        <a href="/llms.txt">Client configurations and instructions</a>
      </div>
    </section>}
    secondary={<section className="setup-step" id="check-connection">
      <h2><span aria-hidden="true">02</span>Check the connection</h2>
      <div>
        <p>Start a new chat. Ask your agent to list the {brand.name} tools, find a theme and read its complete source. If it can’t connect, check the server address and restart your client.</p>
        <p>Your agent builds and previews the site in your project. Keep the source licenses with any work you adapt.</p>
        <div className="docs-workflow-links">
          <a href={mcpRepository + '/blob/main/docs/CLIENTS.md'}>Client setup and troubleshooting</a>
          <ThemeNavigationLink searchParams={params} href="/docs#workflow">Continue with the website workflow</ThemeNavigationLink>
        </div>
      </div>
    </section>}
  />;
}
