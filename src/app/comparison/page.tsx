import brand from '../../brand.json';
import { PageFrame } from '../../migration/PageFrame';
import { contentMetadata, type SearchParams } from '../../migration/metadata';
import { ThemeNavigationLink } from '../../site-theme/ThemeNavigation';
import '../../docs.css';

export const metadata = contentMetadata('Agent comparison', `How ${brand.name} evaluates agent-built websites, the conditions each build receives and which results are available.`, '/comparison');

const sections = [['results', 'Current results'], ['method', 'Method'], ['evidence', 'Evidence'], ['illustration', 'Rough example']] as const;

export default async function ComparisonPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  return <PageFrame page="comparison" searchParams={params}
    hero={<header className="docs-heading comparison-heading">
      <div><p className="docs-eyebrow">Build quality</p><h1>Agent comparison.</h1></div>
      <div className="docs-heading-notes"><p>The same briefs, built with and without {brand.name}, then reviewed under blind labels.</p></div>
    </header>}
    primary={<div className="docs-layout">
      <nav className="docs-navigation comparison-navigation" aria-label="Comparison sections">
        <p className="docs-eyebrow">Contents</p>
        {sections.map(([id, label], index) => <a key={id} href={'#' + id}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{label}</a>)}
      </nav>
      <div className="docs-content">
        <section id="results" className="docs-section" aria-labelledby="results-title">
          <h2 id="results-title">Results pending</h2>
          <p>As of December 30, 2026, the current evaluation has completed 0 of 12 briefs. Free execution capacity has been rate-limited. There is no measured win rate to report.</p>
          <p>The planned evaluation has eight development briefs and four held-out briefs. Earlier fixture checks and catalog reviews remain separate from this evaluation.</p>
          <ThemeNavigationLink searchParams={params} href="/playground">Try the designs yourself</ThemeNavigationLink>
        </section>
        <section id="method" className="docs-section" aria-labelledby="method-title">
          <h2 id="method-title">What stays equal</h2>
          <p>Each brief has three builds. The builder model, task, time limit and output allowance stay the same. Only access to {brand.name} changes.</p>
          <ul>
            <li><h3>Without {brand.name}</h3><p>The builder receives the brief and common instructions, with no {brand.name} resources.</p></li>
            <li><h3>Earlier {brand.name}</h3><p>The same builder works with a pinned earlier MCP package.</p></li>
            <li><h3>Current {brand.name}</h3><p>The same builder works with the candidate MCP package. Its source revision and package hash will accompany the results.</p></li>
          </ul>
          <p>{brand.name} organizes the evaluation. A separate model reviews the builds under randomized labels without seeing which condition produced them. Development captures and reviews must finish before the four held-out briefs are opened.</p>
          <p>The candidate must win at least nine of 12 briefs against each comparator. Its builds must have no serious or critical accessibility findings, and every required interaction must pass.</p>
        </section>
        <section id="evidence" className="docs-section" aria-labelledby="evidence-title">
          <h2 id="evidence-title">What a result includes</h2>
          <p>Each completed case needs the brief, generated source, builder and reviewer model identities, package revisions, resource limits, elapsed time and the review reason. All conditions use the same capture procedure.</p>
          <p>Captures cover 390 and 1440 CSS pixels before and after the required interaction. Behavior checks and automated accessibility scans accompany the visual review. Failed and incomplete runs stay visible.</p>
          <p>A model preference is an assessment under these conditions. It cannot establish human preference, field performance or accessibility across every device.</p>
          <ThemeNavigationLink searchParams={params} href="/docs#review-evidence">Read the review checks</ThemeNavigationLink>
        </section>
        <section id="illustration" className="docs-section" aria-labelledby="illustration-title">
          <h2 id="illustration-title">A deliberately rough example</h2>
          <p>This manually made example exaggerates inconsistent spacing and hierarchy. It is excluded from the evaluation and every score. The measured builds will each receive the same opportunity to meet their brief.</p>
          <details className="docs-capture-example"><summary>View the illustration</summary><p><a href="/comparison/rough-example.html">Open the rough example</a></p><iframe src="/comparison/rough-example.html" title="Manually made rough layout, excluded from evaluation" sandbox="" referrerPolicy="no-referrer" loading="lazy" width="100%" height="380" /></details>
        </section>
      </div>
    </div>}
  />;
}
