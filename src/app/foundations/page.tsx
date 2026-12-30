import brand from '../../brand.json';
import type { CSSProperties } from 'react';
import { PageFrame } from '../../migration/PageFrame';
import { SourceExample } from '../../components/SourceExample';
import { ThemeNavigationLink } from '../../site-theme/ThemeNavigation';
import { contentMetadata, type SearchParams } from '../../migration/metadata';

export const metadata = contentMetadata('Foundations', `The typography, color, space and motion behind ${brand.name}. Explore semantic tokens in dark and light appearance and use the component examples.`, '/foundations');
const colors = [
  ['Background', 'background'],
  ['Surface', 'surface'],
  ['Text', 'ink'],
  ['Secondary text', 'muted'],
  ['Action', 'action'],
  ['Border', 'rule'],
] as const;
const colorCode = '.panel {\n  background: var(--site-surface);\n  color: var(--site-ink);\n  border: 1px solid var(--site-rule);\n}\n\n.panel a {\n  color: var(--site-action);\n}';
const sections = ['Color', 'Typography', 'Space', 'Shape', 'Motion', 'Accessibility'];

export default async function FoundationsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  return <PageFrame page="foundations" searchParams={query}
    hero={<header className="system-page-heading"><div><p className="system-kicker">The system / Foundations</p><h1>A point of view,<br />down to the pixel.</h1></div><p>The choices behind the active website design. Inspect its colors, typography and spacing, then use the same semantic tokens in your own project.</p></header>}
    primary={<div className="system-documentation"><nav className="system-sidebar" aria-label="Foundation sections"><p>ON THIS PAGE</p>{sections.map(section => <a href={'#' + section.toLowerCase()} key={section}>{section}</a>)}<ThemeNavigationLink href="/components" searchParams={query}>Components ↗</ThemeNavigationLink></nav><div className="system-doc-content">
      <section id="color" className="system-doc-section"><h2>Color with a job to do.</h2><p>These swatches follow the active website theme. Actions and boundaries use semantic tokens, so each design can change its palette without changing what a control means. Open the appearance settings to compare both modes.</p><div className="foundation-colors">{colors.map(([label, token]) => <div className="foundation-color" key={token}><span style={{ background: 'var(--site-' + token + ')' }} aria-hidden="true" /><div><strong>{label}</strong><code>--site-{token}</code><small>Follows the active design</small></div></div>)}</div><SourceExample label={`${brand.name} color tokens`} code={colorCode} /></section>
      <section id="typography" className="system-doc-section"><h2>A voice in two registers.</h2><p>The active theme supplies the interface and display families. Monospace stays with code and measurements. This treatment uses compact sans-serif type, while each catalog system retains its declared fonts.</p><div className="foundation-type"><div><small>DISPLAY<br />ACTIVE THEME</small><p className="type-display">Make room<br />for good design.</p></div><div><small>EDITORIAL<br />ACTIVE THEME</small><p className="type-editorial">A little character.</p></div><div><small>BODY<br />ACTIVE THEME</small><p className="type-body">A good interface makes its choices clear. Give the reader enough space, a readable line length and a useful next step.</p></div><div><small>DETAIL<br />JETBRAINS MONO</small><p style={{ fontFamily: 'var(--font-mono)', fontSize: '.75rem', letterSpacing: '.03em' }}>DESIGN / BUILD / REFINE</p></div></div><SourceExample code={'font-family: "Geist", system-ui, sans-serif;\nfont-family: "Newsreader Variable", Georgia, serif;\nfont-family: "JetBrains Mono Variable", monospace;'} /></section>
      <section id="space" className="system-doc-section"><h2>Space is part of the system.</h2><p>Use a four-pixel base to relate details, then give sections enough room to stand apart. Keep page gutters fluid and let text determine the height of its container.</p><div className="foundation-spacing">{[4, 8, 12, 16, 24, 32, 48, 64].map(value => <div key={value}><code>{value}px</code><span style={{ '--space-sample': value / 4 + 'rem' } as CSSProperties} aria-hidden="true" /></div>)}</div><SourceExample code={`/* Fluid page gutter used by ${brand.name}. */
--site-gutter: clamp(1.25rem, 4.5vw, 4.5rem);

/* Content stays flexible when text grows. */
display: grid;
grid-template-columns: minmax(0, 1fr);`} /></section>
      <section id="shape" className="system-doc-section"><h2>Geometry sets the tone.</h2><p>Use a consistent radius within a group. Small corners keep controls precise. Larger corners distinguish a containing surface. The homepage specimen lets you try a radius from 0 to 24 pixels.</p><div className="foundation-motion">{[['Precise', '0'], ['Considered', '.625rem']].map(([name, radius]) => <div key={name} style={{ borderRadius: radius }}><strong>{name}</strong><p>{radius === '0' ? 'A straight edge with a clear boundary.' : 'A softer alternative for containing surfaces.'}</p></div>)}</div><ThemeNavigationLink className="system-text-link" href="/#hero-title" searchParams={query}>Try the live specimen ↗</ThemeNavigationLink></section>
      <section id="motion" className="system-doc-section"><h2>Motion should have a reason.</h2><p>A state change should be easy to follow. Controls respond quickly. Larger transitions take a little longer. The Ferrari form study uses native WebGPU on supported browsers, stops drawing at rest and keeps still artwork when graphics or motion are unavailable.</p><div className="foundation-motion"><div><strong>150–200ms</strong><p>Feedback on controls, hover and selection.</p></div><div><strong>0ms</strong><p>Decorative transitions when reduced motion is requested.</p></div></div><SourceExample code={'@media (prefers-reduced-motion: reduce) {\n  .site-theme-frame * {\n    transition-duration: 0s !important;\n    animation-duration: .01ms !important;\n    animation-iteration-count: 1 !important;\n  }\n}'} /></section>
      <section id="accessibility" className="system-doc-section"><h2>For the person using it.</h2><p>Visible labels, meaningful focus, keyboard operation and useful error recovery belong in the first implementation. Leave room for larger text. Pair status colors with words. Check contrast in each appearance and on the rendered page.</p><p>Automated checks cover part of that work. Review real content and interactions in the browser, then check the result with people and assistive technology.</p><div className="migration-actions"><ThemeNavigationLink className="migration-link" href="/components" searchParams={query}>Try the component states →</ThemeNavigationLink><ThemeNavigationLink className="migration-link" href="/docs#review-evidence" searchParams={query}>The review workflow ↗</ThemeNavigationLink></div></section>
    </div></div>}
  />;
}
