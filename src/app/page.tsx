import { PageFrame } from '../migration/PageFrame';
import { Setup } from '../migration/Setup.client';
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
    hero={<section className="home-hero" aria-labelledby="hero-title"><div className="home-hero-copy">
      <h1 id="hero-title">Build websites <span className="home-title-mark">worth looking at.</span></h1>
      <p className="home-lead">Website themes, design systems and review tools for your coding agent. One connection to the Model Context Protocol.</p>
      <div className="home-actions"><a className="migration-link migration-link-primary" href="#connect">Connect your agent <span aria-hidden="true">→</span></a><ThemeNavigationLink searchParams={query} className="migration-link" href="/themes">Browse {themeCount} themes</ThemeNavigationLink></div>
    </div><div className="theme-wall" aria-hidden="true"><div className="theme-wall-mask"><div className="theme-wall-stage">{[0, 1, 2].map(column => <div className="theme-wall-column" key={column}><div className="theme-wall-track">{featuredThemes.map((theme, index) => <img key={theme.id} src={featuredThemes[(index + 2 * column) % featuredThemes.length].image} alt="" width="960" height="600" loading={index === 0 ? 'eager' : 'lazy'} decoding="async" />)}</div></div>)}</div></div></div></section>}
    primary={<>
      <dl className="home-stats" aria-label="Library"><div><dt>Themes</dt><dd>{themeCount}</dd></div><div><dt>MCP tools</dt><dd>{toolData.publicTools}</dd></div><div><dt>Packages</dt><dd>{resourceData.entries.length.toLocaleString('en-US')}</dd></div></dl>
      <section className="lsp-studies" id="collection" aria-labelledby="collection-title"><div className="lsp-section-intro"><div><p className="lsp-eyebrow">01 / The collection</p><h2 id="collection-title">A point of view.<br />A place to begin.</h2></div><p>Explore a complete composition, learn how it works and adapt its source.</p></div>
        <div className="lustre-editions">{featuredThemes.map((theme, index) => <article className="lustre-edition" key={theme.id}>
          <ThemeNavigationLink searchParams={query} className="lsp-work-open" href={`/themes/${theme.id}`} aria-label={`Explore ${theme.name}`}>
            <span className="lsp-work-art"><span className="theme-image"><img src={theme.image} alt={theme.imageAlt} width="960" height="600" loading="lazy" decoding="async" /></span></span>
          </ThemeNavigationLink>
          <div className="lustre-edition-copy"><p className="lsp-eyebrow">{String(index + 1).padStart(2, '0')} / {theme.category}</p><h3>{theme.name}</h3><p className="lustre-edition-line">{theme.line}</p><p>{theme.move}</p><p>{theme.imageCaption}</p><ThemeNavigationLink searchParams={query} className="migration-link" href={`/themes/${theme.id}`}>Look closer <span aria-hidden="true">↗</span></ThemeNavigationLink></div>
        </article>)}</div>
        <div className="lustre-catalog-link"><ThemeNavigationLink searchParams={query} href="/themes">Browse all {themeCount} themes <span aria-hidden="true">↗</span></ThemeNavigationLink></div>
      </section>
    </>}
    secondary={<>
      <section className="lustre-index" aria-labelledby="index-title">
        <div><h2 id="index-title">Explore the library</h2><p>Pick a starting point.</p></div>
        <div className="lustre-index-links">
          <ThemeNavigationLink searchParams={query} href="/themes"><span><strong>Themes</strong><small>Designs and source files</small></span><span>{themeCount} ↗</span></ThemeNavigationLink>
          <ThemeNavigationLink searchParams={query} href="/resources"><span><strong>Source library</strong><small>Examples and guidance</small></span><span>{resourceData.entries.length.toLocaleString('en-US')} ↗</span></ThemeNavigationLink>
          <ThemeNavigationLink searchParams={query} href="/docs"><span><strong>The manual</strong><small>Client setup</small></span><span aria-hidden="true">↗</span></ThemeNavigationLink>
        </div>
      </section>
      <section className="lustre-connect" id="connect" aria-labelledby="connect-title"><div><p className="lsp-eyebrow">02 / Make the connection</p><h2 id="connect-title">A design library.<br />In your agent’s reach.</h2><p>Connect through the Model Context Protocol (MCP). Ask your agent to inspect a theme, adapt its source, then show you the result.</p><ThemeNavigationLink searchParams={query} href="/docs#quick-start">Read the setup guide <span aria-hidden="true">↗</span></ThemeNavigationLink></div><Setup endpoint={mcpEndpoint} /></section>
    </>}
  />;
}
