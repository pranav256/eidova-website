import { PageFrame } from '../migration/PageFrame';
import { Setup } from '../migration/Setup.client';
import { PrintStudy } from '../migration/PrintStudy.client';
import { ThemeNavigationLink } from '../site-theme/ThemeNavigation';
import { contentMetadata, mcpEndpoint, type SearchParams } from '../migration/metadata';
import { getFeaturedThemes } from '../home-themes';
import { getTheme } from '../lib/theme-catalog';
import toolData from '../showcase-data.json';
import resourceData from '../resource-catalog.json';
import palettes from '../catalog-themes.json';
import '../home.css';

export const metadata = contentMetadata('Eidova — Build websites worth looking at', 'Website blueprints, reference research, themes and review tools for your coding agent. One MCP connection.', '/');

export default async function Home({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const featuredThemes = getFeaturedThemes(getTheme);
  const themeCount = resourceData.entries.filter(entry => entry.category === 'Website themes' || entry.category === 'Draft website themes').length + Object.keys(palettes).length;
  return <PageFrame page="home" searchParams={query}
    hero={<section className="home-hero" aria-labelledby="hero-title">
      <div className="home-hero-copy">
        <p className="home-label">Design tools for coding agents</p>
        <h1 id="hero-title">Build websites <span className="home-title-mark">worth looking at.</span></h1>
        <p className="home-lead">Give your coding agent real website source, design guidance and a way to review what it builds.</p>
        <div className="home-actions">
          <a className="migration-link migration-link-primary" href="#connect">Connect your agent <span aria-hidden="true">↘</span></a>
          <ThemeNavigationLink searchParams={query} className="migration-link" href="/themes">Browse {themeCount} themes <span aria-hidden="true">→</span></ThemeNavigationLink>
        </div>
      </div>
      <PrintStudy />
      <div className="theme-wall" aria-hidden="true"><div className="theme-wall-mask"><div className="theme-wall-stage">
        {[0, 1, 2].map(column => <div className="theme-wall-column" key={column}><div className="theme-wall-track">
          {(column ? featuredThemes.slice(column * 2, column * 2 + 2) : featuredThemes).map(theme => <img key={theme.id} src={theme.image} alt="" width="960" height="600" loading="lazy" decoding="async" />)}
        </div></div>)}
      </div></div></div>
    </section>}
    primary={<>
      <section className="lsp-studies" id="collection" aria-labelledby="collection-title">
        <div className="lsp-section-intro">
          <h2 id="collection-title">Selected themes</h2>
          <div className="lustre-catalog-link"><ThemeNavigationLink searchParams={query} href="/themes">View all {themeCount} themes <span aria-hidden="true">↗</span></ThemeNavigationLink></div>
        </div>
        <div className="lustre-editions">{featuredThemes.map((theme, index) => <article className="lustre-edition" key={theme.id}>
          <ThemeNavigationLink searchParams={query} className="lsp-work-open" href={`/themes/${theme.id}`} aria-label={`Explore ${theme.name}`}>
            <span className="lsp-work-art"><span className="theme-image"><img src={theme.image} alt={theme.imageAlt} width="960" height="600" loading="lazy" decoding="async" /></span></span>
          </ThemeNavigationLink>
          <div className="lustre-edition-copy">
            <h3><ThemeNavigationLink searchParams={query} href={`/themes/${theme.id}`}><span className="lsp-eyebrow">0{index + 1}</span> {theme.name}<span aria-hidden="true">↗</span></ThemeNavigationLink></h3>
            <p className="lustre-edition-line">{theme.line}</p>
          </div>
        </article>)}</div>
      </section>
      <dl className="home-stats" aria-label="Library"><div><dt>Themes</dt><dd>{themeCount}</dd></div><div><dt>MCP tools</dt><dd>{toolData.publicTools}</dd></div><div><dt>Packages</dt><dd>{resourceData.entries.length.toLocaleString('en-US')}</dd></div></dl>
    </>}
    secondary={<>
      <section className="lustre-index" aria-labelledby="index-title">
        <div><h2 id="index-title">Explore the library</h2><p>Start with a working example. Open the design notes to see how it fits together, then take the source into your project.</p></div>
        <div className="lustre-index-links">
          <ThemeNavigationLink searchParams={query} href="/playground"><span><strong>Playground</strong><small>Try a design on Eidova</small></span><span aria-hidden="true">↗</span></ThemeNavigationLink>
          <ThemeNavigationLink searchParams={query} href="/themes"><span><strong>Themes</strong><small>Designs and source files</small></span><span>{themeCount} ↗</span></ThemeNavigationLink>
          <ThemeNavigationLink searchParams={query} href="/resources"><span><strong>Source library</strong><small>Examples and guidance</small></span><span>{resourceData.entries.length.toLocaleString('en-US')} ↗</span></ThemeNavigationLink>
          <ThemeNavigationLink searchParams={query} href="/docs"><span><strong>The manual</strong><small>Client setup</small></span><span aria-hidden="true">↗</span></ThemeNavigationLink>
        </div>
      </section>
      <section className="lustre-connect" id="connect" aria-labelledby="connect-title"><div><h2 id="connect-title">Connect your agent</h2><p>Choose your client and add Eidova as a Model Context Protocol (MCP) server. Ask your agent to adapt a theme to your brief.</p><ThemeNavigationLink searchParams={query} href="/docs#quick-start">Read the setup guide <span aria-hidden="true">↗</span></ThemeNavigationLink></div><Setup endpoint={mcpEndpoint} /></section>
    </>}
  />;
}
