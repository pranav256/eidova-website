import { PageFrame } from '../../migration/PageFrame';
import { NativeFilterForm } from '../../migration/NativeFilterForm.client';
import { WebsitePreview } from '../../migration/WebsitePreview.client';
import { ThemeNavigationFields, ThemeNavigationLink } from '../../site-theme/ThemeNavigation';
import { Button, Input } from '../../migration/FormControls.client';
import { getTheme, getThemeCatalog, parseThemeFilters, themeDetailHref } from '../../lib/theme-catalog';
import { ApplyThemeButton } from '../../site-theme';
import { contentMetadata, firstParam, type SearchParams } from '../../migration/metadata';
import './playground.css';

export const metadata = contentMetadata('Playground', 'Explore complete website themes in an isolated preview, inspect their source and apply available designs to Eidova.', '/playground');

function playgroundHref(params: SearchParams, updates: Record<string, string>) {
  const query = new URLSearchParams();
  for (const name of ['q', 'page', 'preview']) { const value = firstParam(params[name]); if (value) query.set(name, value); }
  for (const [name, value] of Object.entries(updates)) { if (value) query.set(name, value); else query.delete(name); }
  return '/playground' + (query.size ? '?' + query : '') + '#playground';
}

export default async function PlaygroundPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const catalog = getThemeCatalog(parseThemeFilters(params));
  const previewId = firstParam(params.preview) || firstParam(params['page-theme']);
  const selected = previewId ? getTheme(previewId) : undefined;
  return <PageFrame page="playground" searchParams={params}
    hero={<header className="migration-heading"><p className="site-eyebrow">Eidova / Playground</p><h1>Compare in context.</h1><p>Explore a standalone website, inspect its design and source, then apply an available theme to Eidova’s connected pages.</p></header>}
    primary={<div className="migration-playground" id="playground">
      <section className="migration-playground-chooser" aria-labelledby="playground-chooser-title"><h2 id="playground-chooser-title">Find a direction</h2><NativeFilterForm className="migration-filters" action="/playground#playground"><ThemeNavigationFields searchParams={params} />{selected && <Input type="hidden" name="preview" value={selected.id} />}<label htmlFor="playground-search">Search themes<Input id="playground-search" name="q" type="search" defaultValue={catalog.filters.query} placeholder="Search every theme…" maxLength={200} /></label><Button type="submit">Search themes</Button></NativeFilterForm><p className="migration-status" role="status">{catalog.first}–{catalog.last} of {catalog.total} matching themes · {catalog.totalCatalog} in the catalog</p>
        <ul className="migration-playground-list">{catalog.items.map(theme => <li key={theme.id}><ThemeNavigationLink searchParams={params} href={playgroundHref(params, { preview: theme.id })} aria-current={selected?.id === theme.id ? 'true' : undefined}><strong>{theme.title}</strong><span>{theme.category}</span></ThemeNavigationLink></li>)}</ul>
        <nav className="migration-pagination" aria-label="Theme chooser pages">{catalog.filters.page > 1 && <ThemeNavigationLink searchParams={params} href={playgroundHref(params, { page: String(catalog.filters.page - 1) })}>Previous</ThemeNavigationLink>}{catalog.filters.page < catalog.pageCount && <ThemeNavigationLink searchParams={params} href={playgroundHref(params, { page: String(catalog.filters.page + 1) })}>Next</ThemeNavigationLink>}</nav><ThemeNavigationLink searchParams={params} className="migration-inline-link" href="/themes">Open the complete theme catalog</ThemeNavigationLink>
      </section>
      <section className="migration-playground-detail" aria-labelledby="playground-preview-title">{selected ? <><p className="site-eyebrow">Selected theme</p><h2 id="playground-preview-title">{selected.title}</h2><p>{selected.description}</p><div className="migration-actions"><ThemeNavigationLink searchParams={params} className="migration-link" href={themeDetailHref(selected.id)}>Design and source details</ThemeNavigationLink>{selected.implementation.adapterAvailable && <ApplyThemeButton theme={selected.id}>Apply to website</ApplyThemeButton>}</div>{selected.previewHref ? <WebsitePreview title={selected.title} url={selected.previewHref} /> : <div className="migration-reading"><p>The replacement standalone website is not available yet. Its catalog identity and retained design guidance remain accessible.</p><ThemeNavigationLink searchParams={params} className="migration-inline-link" href={selected.sourceHref}>Inspect retained source and licenses</ThemeNavigationLink></div>}{!selected.implementation.rendered && <p className="migration-status">A rendered review of the replacement website and its Eidova theme is still pending.</p>}</> : <><h2 id="playground-preview-title">Choose a website to explore.</h2><p>Select a theme from the list. Preview and source availability are shown for each entry.</p><p className="migration-status">Applying a theme changes Eidova’s presentation while keeping its content, routes and saved preferences.</p></>}</section>
    </div>}
  />;
}
