import brand from '../brand.json';
import { PageFrame } from '../migration/PageFrame';
import { Setup } from '../migration/Setup.client';
import { PrintStudy } from '../migration/PrintStudy.client';
import { ThemeStudy } from '../site-theme/ThemeStudy.client';
import { ThemeNavigationLink } from '../site-theme/ThemeNavigation';
import { contentMetadata, mcpEndpoint, type SearchParams } from '../migration/metadata';
import { getFeaturedThemes, getHomeEditions } from '../home-themes';
import { getTheme, getThemeIds } from '../lib/theme-catalog';
import resourceData from '../resource-catalog.json';
import { FerrariHome } from '../components/FerrariHome';
import '../home.css';

export const metadata = contentMetadata(`${brand.name} · Design systems for what comes next`, 'A design system for coding agents. Explore working components, original website directions and complete source. Build and review in your own project.', '/');

export default async function Home({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const featured = getFeaturedThemes(getTheme);
  const editions = getHomeEditions(getTheme);
  const themeCount = getThemeIds().length;
  return <PageFrame page="home" searchParams={query}
    ferrariHome={<FerrariHome searchParams={query} themeCount={themeCount} resourceCount={resourceData.entries.length} editions={editions} />}
    hero={<section className="home-hero" aria-labelledby="hero-title">
      <div className="home-hero-copy">
        <p className="home-label">The design system for coding agents</p>
        <h1 id="hero-title">Build websites <span className="home-title-mark">worth looking at.</span></h1>
        <p className="home-lead">Give your coding agent working components, complete website source and a considered place to start.</p>
        <div className="home-actions"><ThemeNavigationLink searchParams={query} className="migration-link migration-link-primary" href="/setup">Start building <span aria-hidden="true">↗</span></ThemeNavigationLink><ThemeNavigationLink searchParams={query} className="migration-link" href="/components">Explore the system <span aria-hidden="true">→</span></ThemeNavigationLink></div>
        <p className="home-hero-note">Try a design across this website.</p>
      </div>
      <ThemeStudy editions={editions} themeCount={themeCount} />
    </section>}
    primary={<>
      <div className="home-library-strip"><span>Room for more than one point of view.</span><dl className="home-stats"><div><dt>Design directions</dt><dd>{themeCount}</dd></div><div><dt>Component systems</dt><dd>61</dd></div><div><dt>Source resources</dt><dd>{resourceData.entries.length.toLocaleString('en-US')}</dd></div></dl></div>
      <section className="system-section home-system" aria-labelledby="system-title">
        <div className="system-section-heading"><div><p className="system-kicker">01 / The system</p><h2 id="system-title">It’s the details<br />that make it yours.</h2></div><p>Type with character. Space to breathe. Components that feel like they belong together. Start with the foundations, then make deliberate choices.</p></div>
        <div className="home-foundations">
          <ThemeNavigationLink searchParams={query} href="/foundations#typography" className="foundation-preview type-preview"><span className="foundation-label">Typography <span aria-hidden="true">↗</span></span><span className="type-pair" aria-hidden="true">Aa<span>Aa</span></span><span className="foundation-bottom">A voice before a word is read.</span></ThemeNavigationLink>
          <ThemeNavigationLink searchParams={query} href="/foundations#color" className="foundation-preview color-preview"><span className="foundation-label">Color <span aria-hidden="true">↗</span></span><span className="color-fan" aria-hidden="true"><i /><i /><i /><i /><i /></span><span className="foundation-bottom">Purpose in every shade.</span></ThemeNavigationLink>
          <ThemeNavigationLink searchParams={query} href="/components" className="foundation-preview controls-preview"><span className="foundation-label">Components <span aria-hidden="true">↗</span></span><span className="control-composition" aria-hidden="true"><span>Make it happen <b>↗</b></span><span><i /> A considered choice</span><span><i /><i /><i /><i /><i /><i /><i /></span></span><span className="foundation-bottom">Small pieces. A complete language.</span></ThemeNavigationLink>
        </div>
      </section>
      <section className="system-section home-collection lsp-studies" id="collection" aria-labelledby="collection-title">
        <div className="system-section-heading"><div><p className="system-kicker">02 / The collection</p><h2 id="collection-title">Different by design.</h2></div><div><p>A few starting points from {themeCount} design directions. Each has its own composition, character and source.</p><ThemeNavigationLink searchParams={query} className="system-text-link" href="/themes">Explore the full collection <span aria-hidden="true">↗</span></ThemeNavigationLink></div></div>
        <div className="lustre-editions">{featured.map((theme, index) => <article className="lustre-edition" key={theme.id}>
          <ThemeNavigationLink searchParams={query} className="lsp-work-open" href={'/themes/' + theme.id} aria-label={'Explore ' + theme.name}><span className="lsp-work-art"><img src={theme.image} alt={theme.imageAlt} width="960" height="600" loading="lazy" decoding="async" /></span></ThemeNavigationLink>
          <div className="lustre-edition-copy"><h3><ThemeNavigationLink searchParams={query} href={'/themes/' + theme.id}><span>{theme.name}</span><span aria-hidden="true">↗</span></ThemeNavigationLink></h3><p>{theme.line}</p><span className="edition-number">{String(index + 1).padStart(2, '0')} / SELECTED WORK</span></div>
        </article>)}</div>
      </section>
    </>}
    secondary={<>
      <section className="system-section home-material" aria-labelledby="material-title"><div><p className="system-kicker">03 / Beyond the flat screen</p><h2 id="material-title">A little depth.<br />A different feeling.</h2><p>Materials change how an interface feels. Explore a study in glass, light and form. Move your pointer over it to see the response on supported WebGPU browsers.</p><ThemeNavigationLink searchParams={query} className="system-text-link" href="/foundations#motion">The thinking behind the motion <span aria-hidden="true">↗</span></ThemeNavigationLink><span className="material-note">Static artwork remains available with reduced motion.</span></div><PrintStudy /></section>
      <section className="system-section" aria-labelledby="workflow-title"><div className="system-section-heading"><div><p className="system-kicker">04 / From direction to delivery</p><h2 id="workflow-title">Keep your process.<br />Give it a design system.</h2></div><p>{brand.name} works inside your coding agent. Your project stays the place where things get built, tested and shipped.</p></div><ol className="home-workflow"><li><span>01</span><h3>Find the direction.</h3><p>Bring a brief. Explore complete websites and choose a system that suits the work.</p><ThemeNavigationLink searchParams={query} href="/themes">Find your starting point ↗</ThemeNavigationLink></li><li><span>02</span><h3>Build with the source.</h3><p>Give your agent the actual files, design guidance and licenses. Adapt them in your project.</p><ThemeNavigationLink searchParams={query} href="/resources">See what’s included ↗</ThemeNavigationLink></li><li><span>03</span><h3>Look. Test. Refine.</h3><p>Inspect the real page at different sizes. Check the interaction and repair what needs work.</p><ThemeNavigationLink searchParams={query} href="/docs#review-evidence">Read the review workflow ↗</ThemeNavigationLink></li></ol></section>
      <section className="system-section home-connect lustre-connect" id="connect" aria-labelledby="connect-title"><div><p className="system-kicker">Your next good idea</p><h2 id="connect-title">Let’s make<br /><em>something good.</em></h2><p>Connect your agent once. Find a direction, get the source and make it your own.</p><ThemeNavigationLink searchParams={query} className="system-text-link" href="/setup">The complete setup guide <span aria-hidden="true">↗</span></ThemeNavigationLink></div><Setup endpoint={mcpEndpoint} /></section>
    </>}
  />;
}
