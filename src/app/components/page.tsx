import brand from '../../brand.json';
import { PageFrame } from '../../migration/PageFrame';
import { SystemExamples } from '../../components/SystemExamples.client';
import { ThemeNavigationLink } from '../../site-theme/ThemeNavigation';
import { contentMetadata, type SearchParams } from '../../migration/metadata';

export const metadata = contentMetadata('Components', `Explore the components used to build ${brand.name}. Try buttons, forms, selection, dialogs, feedback and progress with implementation examples.`, '/components');
const sections = ['Buttons', 'Inputs', 'Selection', 'Dialogs', 'Feedback', 'Progress'];

export default async function ComponentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  return <PageFrame page="components" searchParams={query}
    hero={<header className="system-page-heading"><div><p className="system-kicker">The system / Components</p><h1>The building blocks,<br />in use.</h1></div><p>Meet the components behind this website. Try the states, use the keyboard and open the code. Each example uses the controls installed here.</p></header>}
    primary={<div className="system-documentation"><nav className="system-sidebar" aria-label="Component sections"><p>ON THIS PAGE</p>{sections.map(section => <a key={section} href={'#' + section.toLowerCase()}>{section}</a>)}<ThemeNavigationLink searchParams={query} href="/foundations">Foundations ↗</ThemeNavigationLink><ThemeNavigationLink searchParams={query} href="/themes">Explore other systems ↗</ThemeNavigationLink></nav><SystemExamples /></div>}
    secondary={<section className="system-doc-section"><p className="system-kicker">Take it into your project</p><h2>A starting point that fits the work.</h2><p>These examples document {brand.name}’s own interface. For a different visual language, explore the complete catalog and ask your agent for that system’s component source and setup guide.</p><div className="migration-actions"><ThemeNavigationLink searchParams={query} className="migration-link migration-link-primary" href="/setup">Connect your agent ↗</ThemeNavigationLink><ThemeNavigationLink searchParams={query} className="migration-link" href="/themes">Browse the catalog →</ThemeNavigationLink></div></section>}
  />;
}
