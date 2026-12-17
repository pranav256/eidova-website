import type { CSSProperties, ReactNode } from 'react';
import { NativeFilterForm } from '../migration/NativeFilterForm.client';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { ThemeNavigationFields, ThemeNavigationLink } from '../site-theme/ThemeNavigation';
import type { ThemeNavigationParams } from '../lib/theme-selection';
import { themeDetailHref, themeListingHref, type ThemeCatalogPage, type ThemeRecord, type ThemeScreenshot } from './model';
import styles from './catalog.module.css';

const kindName = (theme: ThemeRecord) => theme.implementation.status !== 'pending'
  ? theme.kind === 'system' ? 'Original website · Retained system identity' : 'Original website theme'
  : theme.kind === 'website' ? 'Website theme' : 'Palette and components';

export function CatalogIntro({ count }: { count: number }) {
  return <div className={styles.intro}>
    <h1>Find a theme for your website.</h1>
    <p>Browse {count} themes. Read the design notes and inspect the available source.</p>
    <p className={styles.supporting}>Original websites and structural site appearances are being prepared. Each entry shows what is available and what still needs review.</p>
  </div>;
}

export function CatalogResults({ catalog, searchParams }: { catalog: ThemeCatalogPage; searchParams?: ThemeNavigationParams }) {
  const { filters, items, total, totalCatalog, first, last, pageCount, categories } = catalog;
  return <section className={styles.catalog} aria-label="Theme catalog">
    <NativeFilterForm className={styles.filters} action="/themes" method="get" role="search">
      <ThemeNavigationFields searchParams={searchParams} />
      <div className={styles.field}>
        <label htmlFor="theme-query">Search themes</label>
        <Input id="theme-query" name="q" type="search" maxLength={200} defaultValue={filters.query} placeholder="Name, audience or design characteristic" />
      </div>
      <div className={styles.field}>
        <label htmlFor="theme-kind">Source type</label>
        <select id="theme-kind" name="kind" defaultValue={filters.kind}>
          <option value="all">All {totalCatalog} themes</option>
          <option value="website">Website themes ({catalog.counts.website})</option>
          <option value="system">Palettes and components ({catalog.counts.system})</option>
        </select>
      </div>
      <div className={styles.field}>
        <label htmlFor="theme-category">Category</label>
        <select id="theme-category" name="category" defaultValue={filters.category}>
          <option value="">Every category</option>
          {categories.map(category => <option key={category} value={category}>{category}</option>)}
        </select>
      </div>
      <Button className={`${styles.action} ${styles.primary}`} type="submit">Search themes</Button>
      {(filters.query || filters.kind !== 'all' || filters.category) && <ThemeNavigationLink searchParams={searchParams} className={styles.action} href="/themes">Clear filters</ThemeNavigationLink>}
    </NativeFilterForm>
    <div className={styles.resultSummary}>
      <p>{total ? `${first}–${last} of ${total} themes` : 'No matching themes'}{filters.query ? ` for “${filters.query}”` : ''}</p>
      <span className={styles.supporting}>Sorted by name</span>
    </div>
    {items.length ? <ul className={styles.grid}>
      {items.map(theme => {
        const screenshot = theme.implementation.screenshots.find(shot => shot.view === 'standalone') ?? theme.implementation.screenshots[0];
        return <li key={theme.id} className={styles.card}>
          {screenshot ? <figure>
            <ThemeNavigationLink searchParams={searchParams} href={themeDetailHref(theme.id)} aria-label={`View ${theme.title} design details`}>
              <img className={styles.thumb} src={screenshot.url} alt={screenshot.alt} width={640} height={400} loading="lazy" decoding="async" />
            </ThemeNavigationLink>
            {screenshot.retained && <figcaption>Retained catalog capture</figcaption>}
          </figure> : <div className={styles.plainPreview}>
            <span className={styles.supporting}>{kindName(theme)}</span>
            <code>{theme.id}</code>
          </div>}
          <h2><ThemeNavigationLink searchParams={searchParams} href={themeDetailHref(theme.id)}>{theme.title}</ThemeNavigationLink></h2>
          <p>{theme.description}</p>
          <p className={styles.supporting}>{theme.provenance.license} · {theme.implementation.status === 'pending' ? 'Original website in progress' : theme.implementation.rendered ? 'Rendered evidence recorded' : 'Rendered review pending'}</p>
        </li>;
      })}
    </ul> : <div className={styles.empty}>
      <p>Try a shorter name, remove a category, or browse the full collection.</p>
      <ThemeNavigationLink searchParams={searchParams} className={styles.action} href="/themes">Browse all {totalCatalog} themes</ThemeNavigationLink>
    </div>}
    {pageCount > 1 && <nav className={styles.pagination} aria-label="Theme catalog pages">
      {filters.page > 1 ? <ThemeNavigationLink searchParams={searchParams} className={styles.action} href={themeListingHref({ ...filters, page: filters.page - 1 })} rel="prev">Previous page</ThemeNavigationLink> : <span />}
      <div className={styles.pageNumbers}>
        {Array.from({ length: pageCount }, (_, index) => index + 1).map(page => page === filters.page
          ? <span key={page} aria-current="page" aria-label={`Page ${page}`}>{page}</span>
          : <ThemeNavigationLink searchParams={searchParams} key={page} href={themeListingHref({ ...filters, page })} aria-label={`Page ${page}`}>{page}</ThemeNavigationLink>)}
      </div>
      {filters.page < pageCount ? <ThemeNavigationLink searchParams={searchParams} className={styles.action} href={themeListingHref({ ...filters, page: filters.page + 1 })} rel="next">Next page</ThemeNavigationLink> : <span />}
    </nav>}
  </section>;
}

export function ThemeIntro({ theme, searchParams }: { theme: ThemeRecord; searchParams?: ThemeNavigationParams }) {
  return <div className={styles.intro}>
    <nav aria-label="Breadcrumb"><ThemeNavigationLink searchParams={searchParams} href="/themes">Themes</ThemeNavigationLink><span aria-hidden="true">/</span><span>{theme.title}</span></nav>
    <h1>{theme.title}</h1>
    <p>{theme.description}</p>
    <p className={styles.supporting}>{kindName(theme)} · {theme.category} · {theme.provenance.license}</p>
  </div>;
}

function DesignNotes({ title, notes, missing }: { title: string; notes: string[]; missing: string }) {
  return <div className={styles.section}>
    <h3>{title}</h3>
    {notes.length ? <ul>{notes.map((note, index) => <li key={index}>{note}</li>)}</ul> : <p className={styles.supporting}>{missing}</p>}
  </div>;
}

export function ThemeDesign({ theme, searchParams }: { theme: ThemeRecord; searchParams?: ThemeNavigationParams }) {
  const screenshots = theme.implementation.screenshots;
  return <div className={styles.detail}>
    <section className={styles.section} aria-labelledby="theme-preview-heading">
      <h2 id="theme-preview-heading">See the design</h2>
      {screenshots.some(shot => shot.retained) ? <ScreenshotFigures screenshots={screenshots} title={theme.title} /> : <>
        <div className={styles.section}><h3>Standalone website</h3>{screenshots.some(shot => shot.view === 'standalone') ? <ScreenshotFigures screenshots={screenshots.filter(shot => shot.view === 'standalone')} title={theme.title} /> : <p>A screenshot of this entry’s original website has not been published yet. The available source is linked below.</p>}</div>
        {theme.implementation.status !== 'pending' && <div className={styles.section}><h3>Eidova appearance</h3>{screenshots.some(shot => shot.view === 'eidova') ? <ScreenshotFigures screenshots={screenshots.filter(shot => shot.view === 'eidova')} title={theme.title} /> : <p>A screenshot of this entry applied to Eidova has not been published yet.</p>}</div>}
      </>}
      <div className={styles.actions}>
        {theme.previewHref && <ThemeNavigationLink searchParams={searchParams} className={`${styles.action} ${styles.primary}`} href={theme.previewHref}>{theme.implementation.status === 'pending' ? 'Open retained example' : 'Open website preview'}</ThemeNavigationLink>}
      </div>
      {(theme.sourceHref || theme.downloadHref) && <details className={styles.resourceDisclosure}>
        <summary>Source and downloads</summary>
        <div className={styles.actions}>
        {theme.sourceHref && <ThemeNavigationLink searchParams={searchParams} className={styles.action} href={theme.sourceHref}>{theme.implementation.status === 'pending' ? 'Read retained source' : 'Read website source'}</ThemeNavigationLink>}
        {theme.downloadHref && <a className={styles.action} href={theme.downloadHref} download>Download source</a>}
        </div>
      </details>}
    </section>
    <section className={styles.section} aria-labelledby="theme-character-heading">
      <h2 id="theme-character-heading">Design character</h2>
      {theme.design.summary !== theme.description && <p>{theme.design.summary}</p>}
      {theme.concept && <dl className={styles.facts}>
        <dt>Website concept</dt><dd>{theme.concept.name}</dd>
        <dt>Audience</dt><dd>{theme.concept.audience}</dd>
        <dt>Purpose</dt><dd>{theme.concept.purpose}</dd>
        <dt>Main interaction</dt><dd>{theme.concept.primaryAction}</dd>
      </dl>}
      <DesignNotes title="Composition" notes={theme.design.composition} missing="Detailed composition notes for the replacement website have not been recorded yet. Inspect the retained example before adapting its structure." />
      <DesignNotes title="Typography" notes={theme.design.typography} missing="Font families and font licensing are recorded in the available source, rather than inferred from the catalog description." />
      {theme.design.palette.length > 0 && <div className={styles.section}>
        <h3>{theme.implementation.status === 'pending' ? 'Retained palette' : 'Palette'}</h3>
        <ul className={styles.swatches}>{theme.design.palette.map(color => <li key={color.name}>
          <span className={styles.swatch} style={{ backgroundColor: color.value } satisfies CSSProperties} aria-hidden="true" />
          <span>{color.name}<code>{color.value}</code></span>
        </li>)}</ul>
      </div>}
      <DesignNotes title="Materials and surfaces" notes={theme.design.materials} missing="Material and surface guidance for the replacement website is still being authored." />
      {theme.design.useCases.length > 0 && <DesignNotes title="Where it fits" notes={theme.design.useCases} missing="" />}
    </section>
    {theme.design.guide && <section className={styles.section} aria-labelledby="theme-adaptation-heading">
      {theme.id === 'draft-baseline-mistral-ai' ? <details className={styles.section}>
        <summary><span id="theme-adaptation-heading">Full adaptation guide</span></summary>
        <p className={styles.supporting}>From <a href={theme.design.guide.href}>{theme.design.guide.path}</a> in this source revision. These notes describe the implementation; review status is recorded separately.</p>
        {theme.design.guide.sections.map((section, index) => <div className={styles.guideSection} key={index}>
          {section.heading && <h3>{section.heading}</h3>}
          {section.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </div>)}
      </details> : <>
      <h2 id="theme-adaptation-heading">Authored design and adaptation guide</h2>
      <p className={styles.supporting}>From <a href={theme.design.guide.href}>{theme.design.guide.path}</a> in this source revision. These notes describe the implementation; review status is recorded separately.</p>
      {theme.design.guide.sections.map((section, index) => <div className={styles.guideSection} key={index}>
        {section.heading && <h3>{section.heading}</h3>}
        {section.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      </div>)}
      </>}
    </section>}
  </div>;
}

function ScreenshotFigures({ screenshots, title }: { screenshots: ThemeScreenshot[]; title: string }) {
  return <>{screenshots.map(screenshot => <figure className={styles.screenshot} key={`${screenshot.view ?? 'retained'}:${screenshot.mode ?? ''}:${screenshot.url}`}>
    <a href={screenshot.url} aria-label={`Open full screenshot of ${title}`}><img src={screenshot.url} alt={screenshot.alt} width={screenshot.width} height={screenshot.height} decoding="async" loading="lazy" /></a>
    <figcaption className={styles.supporting}>{screenshot.caption}</figcaption>
  </figure>)}</>;
}

export function ThemeUsage({ theme, applyAction, searchParams }: { theme: ThemeRecord; applyAction?: ReactNode | null; searchParams?: ThemeNavigationParams }) {
  const registry = theme.resourceKind === 'registry';
  return <div className={styles.detail}>
    <section className={styles.section} aria-labelledby="theme-use-heading">
      <h2 id="theme-use-heading">Use this theme</h2>
      {theme.implementation.status === 'pending' && <p>The original website and whole-site appearance are in progress. The retained source remains available for inspection; it is not the replacement implementation.</p>}
      <div className={styles.actions}>
        {applyAction === null ? null : <Button type="button" variant="outline" className={styles.action} disabled aria-describedby="theme-apply-status">Apply to website</Button>}
        {theme.setupHref && <ThemeNavigationLink searchParams={searchParams} className={styles.action} href={theme.setupHref}>Read setup instructions</ThemeNavigationLink>}
        {theme.designGuideHref && <ThemeNavigationLink searchParams={searchParams} className={styles.action} href={theme.designGuideHref}>Read adaptation guide</ThemeNavigationLink>}
      </div>
      {!theme.implementation.adapterAvailable && <p id="theme-apply-status" className={styles.supporting}>This entry’s structural Eidova appearance is not available yet.</p>}
      <ol>
        <li>{registry ? <>Read the design guide and the registry index, <code>{theme.entrypoint}</code>. Its <code>registryDependencies</code> list identifies the available source items. Retrieve the components you need with their companion styles, scripts and required notices.</> : <>Read the source entrypoint, <code>{theme.entrypoint}</code>, and its setup instructions. Keep companion styles, scripts, fonts and required notices together.</>}</li>
        <li>Adapt the composition around your audience, real content and primary action. Check font and image permissions before reusing individual assets.</li>
        <li>Run the implementation locally, exercise its main interaction, then inspect desktop and narrow layouts with keyboard navigation and reduced motion.</li>
      </ol>
      {theme.design.adaptation.length > 0 && <DesignNotes title="Adaptation notes" notes={theme.design.adaptation} missing="" />}
      <h3>Ask your coding agent</h3>
      <pre className={styles.prompt}>{registry
        ? `Read Eidova design guidance ${theme.sourceUri}. Inspect the retained registry index at ${theme.sourceHref}; retrieve the needed component items and their registryDependencies, including globals. Read setup and license notices before implementation. This kit is retained source; the replacement website is still in progress.`
        : `Read Eidova resource ${theme.sourceUri}. Retrieve the complete file list and required source files, following pagination until each file is complete. Read setup and license notices before implementation.`} Adapt {theme.title} to my real content and primary action. Render the result, inspect responsive layouts and keyboard behavior, repair specific findings and report which checks actually ran.</pre>
      <ThemeNavigationLink searchParams={searchParams} className={styles.action} href="/docs">Connect your coding agent</ThemeNavigationLink>
    </section>
    <section className={styles.section} aria-labelledby="theme-source-heading">
      <h2 id="theme-source-heading">Source and provenance</h2>
      <dl className={styles.facts}>
        <dt>Stable identity</dt><dd><code>{theme.id}</code></dd>
        <dt>Source</dt><dd>{theme.resourceKind}{theme.fileCount !== undefined ? ` · ${theme.fileCount} files` : ' · File count not recorded'}</dd>
        <dt>Package license</dt><dd>{theme.provenance.license}</dd>
        <dt>Authorship</dt><dd>{theme.provenance.author ?? 'See the retained source and individual notices. Authorship of the replacement website has not been recorded yet.'}</dd>
        <dt>Original website</dt><dd>{theme.implementation.status === 'pending' ? 'In progress' : 'Implemented'}</dd>
        <dt>Rendered review</dt><dd>{theme.implementation.rendered ? 'Both internal reviews recorded for this revision' : theme.implementation.reviews ? 'Internal review incomplete' : 'Not recorded for a replacement revision'}</dd>
        {theme.implementation.reviews && <>
          <dt>Standalone review</dt><dd>{theme.implementation.reviews.standalone === 'passed' ? 'Internal review recorded for this revision' : 'Pending'}</dd>
          <dt>Eidova review</dt><dd>{theme.implementation.reviews.eidova === 'passed' ? 'Internal review recorded for this revision' : 'Pending'}</dd>
          <dt>Human visual approval</dt><dd>Not recorded</dd>
        </>}
        {theme.implementation.revision && <><dt>Revision</dt><dd><code>{theme.implementation.revision}</code></dd></>}
      </dl>
      <p>{theme.provenance.note}</p>
      {theme.id === 'draft-baseline-mistral-ai' ? <details className={styles.section}>
      <summary><strong>Complete source provenance and licenses</strong></summary>
      {theme.provenance.authored && theme.provenance.authored.length > 0 && <div className={styles.section}>
        <h3>Authored source files</h3>
        <ul>{theme.provenance.authored.map(file => <li key={file.path}><a href={file.href}>{file.path}</a></li>)}</ul>
      </div>}
      {theme.provenance.upstream && theme.provenance.upstream.length > 0 && <div className={styles.section}>
        <h3>Retained source attribution</h3>
        {theme.provenance.upstream.map((source, index) => <div className={styles.guideSection} key={index}>
          <p>{source.url ? <a href={source.url}>{source.source}</a> : source.source} · {source.license}</p>
          {source.note && <p>{source.note}</p>}
          {source.files.length > 0 && <p>Retained files: {source.files.map((file, index) => <span key={file.path}>{index > 0 && ', '}<a href={file.href}>{file.path}</a></span>)}</p>}
          {source.notices.length > 0 && <p>Notices: {source.notices.map((notice, index) => <span key={notice.path}>{index > 0 && ', '}<a href={notice.href}>{notice.path}</a></span>)}</p>}
        </div>)}
      </div>}
      {theme.provenance.assets && theme.provenance.assets.length > 0 && <div className={styles.section}>
        <h3>Asset and font credits</h3>
        <ul>{theme.provenance.assets.map(asset => <li key={asset.path}>
          <a href={asset.href}>{asset.path}</a> · {asset.author} · {asset.license}
          {asset.source && <p>{asset.source}</p>}
          {asset.notice && <p><a href={asset.notice.href}>Read {asset.notice.path}</a></p>}
        </li>)}</ul>
      </div>}
      {theme.provenance.notices && theme.provenance.notices.length > 0 && <details className={styles.section}>
        <summary><strong>All source licenses and notices</strong></summary>
        <ul>{theme.provenance.notices.map(notice => <li key={notice.path}><a href={notice.href}>{notice.path}</a></li>)}</ul>
      </details>}
      <div className={styles.actions}>{theme.provenance.references.map(reference => <ThemeNavigationLink searchParams={searchParams} className={styles.action} key={reference.href} href={reference.href}>{reference.label}</ThemeNavigationLink>)}</div>
      </details> : <>
      {theme.provenance.authored && theme.provenance.authored.length > 0 && <div className={styles.section}>
        <h3>Authored source files</h3>
        <ul>{theme.provenance.authored.map(file => <li key={file.path}><a href={file.href}>{file.path}</a></li>)}</ul>
      </div>}
      {theme.provenance.upstream && theme.provenance.upstream.length > 0 && <div className={styles.section}>
        <h3>Retained source attribution</h3>
        {theme.provenance.upstream.map((source, index) => <div className={styles.guideSection} key={index}>
          <p>{source.url ? <a href={source.url}>{source.source}</a> : source.source} · {source.license}</p>
          {source.note && <p>{source.note}</p>}
          {source.files.length > 0 && <p>Retained files: {source.files.map((file, index) => <span key={file.path}>{index > 0 && ', '}<a href={file.href}>{file.path}</a></span>)}</p>}
          {source.notices.length > 0 && <p>Notices: {source.notices.map((notice, index) => <span key={notice.path}>{index > 0 && ', '}<a href={notice.href}>{notice.path}</a></span>)}</p>}
        </div>)}
      </div>}
      {theme.provenance.assets && theme.provenance.assets.length > 0 && <div className={styles.section}>
        <h3>Asset and font credits</h3>
        <ul>{theme.provenance.assets.map(asset => <li key={asset.path}>
          <a href={asset.href}>{asset.path}</a> · {asset.author} · {asset.license}
          {asset.source && <p>{asset.source}</p>}
          {asset.notice && <p><a href={asset.notice.href}>Read {asset.notice.path}</a></p>}
        </li>)}</ul>
      </div>}
      {theme.provenance.notices && theme.provenance.notices.length > 0 && <div className={styles.section}>
        <h3>Source licenses and notices</h3>
        <ul>{theme.provenance.notices.map(notice => <li key={notice.path}><a href={notice.href}>{notice.path}</a></li>)}</ul>
      </div>}
      <div className={styles.actions}>{theme.provenance.references.map(reference => <ThemeNavigationLink searchParams={searchParams} className={styles.action} key={reference.href} href={reference.href}>{reference.label}</ThemeNavigationLink>)}</div>
      </>}
      {!theme.downloadHref && <p className={styles.supporting}>A versioned download for the replacement website is not available yet. {registry ? 'The retained registry items are linked above.' : 'Individual retained files can be downloaded from the source reader.'}</p>}
    </section>
    <nav className={styles.related} aria-label="More theme resources">
      <ThemeNavigationLink searchParams={searchParams} href="/themes">Browse every theme</ThemeNavigationLink>
      <ThemeNavigationLink searchParams={searchParams} href={theme.sourceHref}>Inspect source files</ThemeNavigationLink>
      <ThemeNavigationLink searchParams={searchParams} href="/docs">Read the design workflow</ThemeNavigationLink>
    </nav>
  </div>;
}
