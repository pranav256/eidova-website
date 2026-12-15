import type { Metadata } from 'next';
import { NativeFilterForm } from '../../migration/NativeFilterForm.client';
import { PageFrame } from '../../migration/PageFrame';
import { ResourceActions } from '../../migration/ResourceActions.client';
import { ThemeNavigationFields, ThemeNavigationLink } from '../../site-theme/ThemeNavigation';
import { Button, Input } from '../../migration/FormControls.client';
import { resourceEntries, resourceHref, resourceResults, resourceTypes } from '../../migration/resource-data';
import { contentMetadata, firstParam, type SearchParams } from '../../migration/metadata';
import '../../resources.css';

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const { canonical } = resourceResults(await searchParams);
  return contentMetadata('Resources', 'Find design references, complete source files, previews and licenses in Eidova’s resource library.', canonical);
}

export default async function ResourcesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const { query, kind, entries: visible, matchingCount, total, offset, page, pageCount, selected, more } = resourceResults(params);
  const visibleKeys = new Set(visible.flat().map(entry => `${entry.kind}/${entry.id}`));
  const pagination = !more && pageCount > 1 && <nav className="migration-pagination" aria-label="Resource pages">
    {page > 1 && <ThemeNavigationLink searchParams={params} href={resourceHref(query, kind, 'all', page - 1)}>Previous page</ThemeNavigationLink>}
    <span>Page {page} of {pageCount}</span>
    {page < pageCount && <ThemeNavigationLink searchParams={params} href={resourceHref(query, kind, 'all', page + 1)}>Next page</ThemeNavigationLink>}
  </nav>;
  return <PageFrame page="resources" searchParams={params}
    hero={<header className="migration-heading"><p className="site-eyebrow">Eidova / The library</p><h1>Resources</h1><p>Find a direction. Preview the original. Take the source.</p><p>{resourceEntries.length.toLocaleString('en-US')} source packages, with their original instructions and licenses.</p></header>}
    primary={<section className="resource-library resource-atlas" id="resources" aria-label="Resource library">
      <NativeFilterForm className="migration-filters" action="/resources"><ThemeNavigationFields searchParams={params} /><label htmlFor="resource-search">Search resources<Input id="resource-search" type="search" name="q" defaultValue={query} placeholder="Search resources…" maxLength={200} /></label><label htmlFor="resource-type">Resource type<select id="resource-type" name="kind" defaultValue={kind}>{resourceTypes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label><Button type="submit">Search resources</Button></NativeFilterForm>
      {(query || kind !== 'all') && <ThemeNavigationLink searchParams={params} className="text-link" href="/resources">Clear resource filters</ThemeNavigationLink>}
      <p className="result-count" role="status">Showing {pagination ? `${offset + 1}–${offset + visible.length}` : visible.length} of {total} resources{matchingCount > total && ` · ${matchingCount} source packages`}</p>
      {pagination}
      {selected && !visibleKeys.has(`${selected.kind}/${selected.id}`) && <section className="migration-section"><h2>{selected.name}</h2><p>{selected.purpose}</p><ResourceActions entry={selected} initialMode={firstParam(params.view) === 'preview' ? 'preview' : 'source'} /></section>}
      {total === 0 ? <div className="catalog-message"><h2>No matching resources.</h2><p>Try another name or clear the filters.</p></div> : <ul className="resource-list">{visible.map(packages => { const entry = packages[0]; return <li key={`${entry.kind}/${entry.id}`}>
        <div><h2>{entry.name}</h2><p className="resource-description">{entry.purpose}</p><p className="resource-meta">{entry.category} · {entry.license}{entry.attribution ? ` · ${entry.attribution}` : ''} · {entry.fileCount} files</p><details><summary>Details</summary><p className="resource-original-description">{entry.description}</p><p>Start with <code>{entry.entrypoint}</code></p><p className="resource-uri">MCP resource: <code>design://eidova/{entry.kind}/{entry.id}</code></p><a className="text-link" href={`/api/resources/${entry.kind}/${entry.id}/file?path=${encodeURIComponent(entry.entrypoint)}`} download={entry.entrypoint}>Download {entry.entrypoint}</a>{packages.length > 1 && <div className="resource-source-options"><p>This preview is shared by {packages.length} source packages. Each keeps its original instructions and license.</p>{packages.slice(1).map(alternate => <div key={`${alternate.kind}/${alternate.id}`}><p>{alternate.name} · {alternate.license} · {alternate.fileCount} files</p><p>{alternate.description}</p><ResourceActions entry={alternate} initialMode={selected?.kind === alternate.kind && selected.id === alternate.id ? firstParam(params.view) === 'preview' ? 'preview' : 'source' : undefined} /><a className="text-link" href={`/api/resources/${alternate.kind}/${alternate.id}/file?path=${encodeURIComponent(alternate.entrypoint)}`} download={alternate.entrypoint}>Download {alternate.entrypoint}</a></div>)}</div>}</details></div>
        <ResourceActions entry={entry} initialMode={selected?.kind === entry.kind && selected.id === entry.id ? firstParam(params.view) === 'preview' ? 'preview' : 'source' : undefined} />
      </li>; })}</ul>}
      {more && <nav className="migration-pagination" aria-label="More resources">
        <ThemeNavigationLink searchParams={params} href={more}>Show more resources</ThemeNavigationLink>
        <ThemeNavigationLink searchParams={params} href={resourceHref(query, kind, 'all')}>Show all {total} resources{pageCount > 1 && ' in pages'}</ThemeNavigationLink>
      </nav>}
      {pagination}
      <details className="resource-about"><summary>Use with your agent</summary><p>Use <code>search-resources</code> to find a design, then <code>read-resource</code> to load its files. Each reader includes an agent prompt and downloads. Keep the included licenses with your project.</p></details>
    </section>}
  />;
}
