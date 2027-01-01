import brand from '../../brand.json';
import { PageFrame } from '../../migration/PageFrame';
import { NativeFilterForm } from '../../migration/NativeFilterForm.client';
import { WebsitePreview } from '../../migration/WebsitePreview.client';
import { ThemeNavigationFields, ThemeNavigationLink } from '../../site-theme/ThemeNavigation';
import { Button, Input } from '../../migration/FormControls.client';
import { getThemeSummary, getThemeCatalog, parseThemeFilters, themeDetailHref } from '../../lib/theme-catalog';
import { ApplyThemeButton } from '../../site-theme';
import { contentMetadata, firstParam, type SearchParams } from '../../migration/metadata';
import './playground.css';

export const metadata = contentMetadata('Playground', `Explore complete website themes in an isolated preview, inspect their source and apply available designs to ${brand.name}.`, '/playground');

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
  const selected = previewId ? getThemeSummary(previewId) : catalog.items.find(theme => theme.previewHref);
  return <PageFrame page="playground" searchParams={params}
    hero={<header className="migration-heading playground-heading">
      <p className="site-eyebrow">{brand.name} / Playground · {catalog.totalCatalog} themes</p>
      <h1>Compare in context.</h1>
      <p>Preview a standalone site at desktop or mobile width. Apply its theme to see how it changes {brand.name}.</p>
    </header>}
    primary={<div className="migration-playground" id="playground">
      <section className="migration-playground-chooser" aria-labelledby="playground-chooser-title">
        <h2 id="playground-chooser-title">Find a direction</h2>
        <NativeFilterForm className="migration-filters" action="/playground#playground">
          <ThemeNavigationFields searchParams={params} />
          {previewId && selected && <Input type="hidden" name="preview" value={selected.id} />}
          <label htmlFor="playground-search">Search themes
            <Input id="playground-search" name="q" type="search" defaultValue={catalog.filters.query} placeholder="Name or style" maxLength={200} />
          </label>
          <Button type="submit" aria-label="Search themes">Search</Button>
        </NativeFilterForm>
        <p className="migration-status" role="status">{catalog.total ? `${catalog.first}–${catalog.last} of ${catalog.total} matching themes` : 'No matching themes.'}</p>
        <a className="playground-skip" href="#playground-preview-title">Skip to preview</a>
        <ul className="migration-playground-list">{catalog.items.map((theme, index) => <li key={theme.id}>
          <ThemeNavigationLink searchParams={params} href={playgroundHref(params, { preview: theme.id })} aria-current={selected?.id === theme.id ? 'true' : undefined}>
            <span aria-hidden="true">{String(catalog.first + index).padStart(3, '0')}</span>
            <strong>{theme.title}</strong>
            <span>{theme.category}</span>
          </ThemeNavigationLink>
        </li>)}</ul>
        {catalog.pageCount > 1 && <nav className="migration-pagination" aria-label="Theme chooser pages">
          {catalog.filters.page > 1 && <ThemeNavigationLink searchParams={params} href={playgroundHref(params, { page: String(catalog.filters.page - 1) })}>Previous</ThemeNavigationLink>}
          <span>Page {catalog.filters.page} of {catalog.pageCount}</span>
          {catalog.filters.page < catalog.pageCount && <ThemeNavigationLink searchParams={params} href={playgroundHref(params, { page: String(catalog.filters.page + 1) })}>Next</ThemeNavigationLink>}
        </nav>}
        <ThemeNavigationLink searchParams={params} className="migration-inline-link" href="/themes">Open the complete theme catalog</ThemeNavigationLink>
      </section>
      <section className="migration-playground-detail" aria-labelledby="playground-preview-title">
        {selected ? <>
          <div className="playground-selection">
            <div>
              <p className="site-eyebrow">Selected theme / {selected.category}</p>
              <h2 id="playground-preview-title" tabIndex={-1}>{selected.title}</h2>
            </div>
            <div className="migration-actions">
              <ThemeNavigationLink searchParams={params} className="migration-link" href={themeDetailHref(selected.id)}>Design and source details</ThemeNavigationLink>
              {selected.implementation.adapterAvailable && <ApplyThemeButton theme={selected.id}>Apply to website</ApplyThemeButton>}
            </div>
          </div>
          <p>{selected.description}</p>
          {selected.previewHref ? <WebsitePreview title={selected.title} url={selected.previewHref} /> : <div className="migration-reading">
            <p>The standalone website isn’t available yet. You can still read the design guidance and source files.</p>
            <ThemeNavigationLink searchParams={params} className="migration-inline-link" href={selected.sourceHref}>Inspect retained source and licenses</ThemeNavigationLink>
          </div>}
          {!selected.implementation.rendered && <p className="migration-status">A rendered review of the standalone website and its {brand.name} theme is still pending.</p>}
        </> : <>
          <h2 id="playground-preview-title" tabIndex={-1}>Choose a website to explore.</h2>
          <p>{catalog.total ? 'Select a theme from the list to see its preview and source options.' : 'Try a different name or clear the search field.'}</p>
        </>}
      </section>
    </div>}
  />;
}
