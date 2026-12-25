import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTheme, getThemeIds, themeDetailHref, type ThemeSearchParams } from '../../../../lib/theme-catalog';
import { PageFrame } from '../../../../migration/PageFrame';
import { contentMetadata } from '../../../../migration/metadata';
import { ThemeNavigationLink } from '../../../../site-theme/ThemeNavigation';
import styles from '../../../../catalog/catalog.module.css';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<ThemeSearchParams> };
const FILES_PER_PAGE = 40;

export const dynamicParams = false;

export function generateStaticParams() {
  return getThemeIds().map(id => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const theme = getTheme((await params).id);
  if (!theme) notFound();
  const hasVersionedFiles = Boolean(theme.implementation.revision && theme.sourceFiles?.length);
  const description = hasVersionedFiles
    ? `Inspect the versioned website source files and setup for ${theme.title}.`
    : theme.implementation.revision
      ? `The published source package for ${theme.title} does not have an available file listing.`
      : `The replacement website source for ${theme.title} is not packaged yet. Open its retained catalog source and license notices.`;
  return { ...contentMetadata(`${theme.title} source`, description, themeDetailHref(theme.id) + '/source'), robots: { index: false, follow: true } };
}

export default async function ThemeSourcePage({ params, searchParams }: Props) {
  const theme = getTheme((await params).id);
  if (!theme) notFound();
  const search = await searchParams;
  const requested = Array.isArray(search['file-page']) ? search['file-page'][0] : search['file-page'];
  const all = theme.sourceFiles ?? [];
  const pageCount = Math.max(1, Math.ceil(all.length / FILES_PER_PAGE));
  const page = Math.min(pageCount, requested && /^\d{1,5}$/.test(requested) ? Math.max(1, Number(requested)) : 1);
  const files = all.slice((page - 1) * FILES_PER_PAGE, page * FILES_PER_PAGE);
  const href = themeDetailHref(theme.id) + '/source';
  const paginationHref = (targetPage: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(search)) {
      if (['file-page', 'theme', 'mode'].includes(key) || value === undefined) continue;
      for (const item of Array.isArray(value) ? value : [value]) params.append(key, item);
    }
    if (targetPage > 1) params.set('file-page', String(targetPage));
    return href + (params.size ? `?${params.toString()}` : '');
  };
  const hasVersionedFiles = Boolean(theme.implementation.revision && all.length);
  return <PageFrame page="theme-detail" searchParams={search}
    hero={<div className={styles.intro}>
      <nav aria-label="Breadcrumb"><ThemeNavigationLink searchParams={search} href={themeDetailHref(theme.id)}>{theme.title}</ThemeNavigationLink><span aria-hidden="true">/</span><span aria-current="page">Source files</span></nav>
      <h1>{theme.title} source files</h1>
      <p className={styles.abstract}>{hasVersionedFiles
        ? 'Versioned source files, assets and notices for this implementation. Every listed file belongs to the same source revision.'
        : theme.implementation.revision
          ? 'A versioned implementation is published, but its source file listing is unavailable.'
          : 'The replacement website source has not been packaged. The retained catalog source is available below.'}</p>
    </div>}
    primary={<section className={styles.source} aria-label="Source files">
      <div className={`${styles.section} ${styles.package}`}>
        {theme.implementation.revision && <>
          <h2>Package details</h2>
          <dl className={styles.facts}>
            <dt>Revision</dt><dd><code>{theme.implementation.revision}</code></dd>
            {hasVersionedFiles && <>
              <dt>Authorship</dt><dd>{theme.provenance.author ?? 'See the retained source and individual notices.'}</dd>
              <dt>Package license</dt><dd>{theme.provenance.license}</dd>
            </>}
          </dl>
        </>}
        {hasVersionedFiles ? <ThemeNavigationLink searchParams={search} href={`${themeDetailHref(theme.id)}#theme-source-heading`}>View source attribution, asset credits and notices</ThemeNavigationLink>
          : theme.implementation.revision ? <p>No source file listing is available for this published revision.</p> : <>
            <h2>Retained catalog source</h2>
            <p>This retained source is separate from a downloadable replacement website package. Review its source and license notices before adapting it.</p>
            <ThemeNavigationLink searchParams={search} className={styles.action} href={theme.sourceHref}>Read retained source and notices</ThemeNavigationLink>
          </>}
        <div className={styles.actions}>
          {theme.downloadHref && <a className={`${styles.action} ${styles.primary}`} href={theme.downloadHref} download>Download complete source</a>}
          {theme.manifestHref && <a className={styles.action} href={theme.manifestHref}>Inspect file digests</a>}
          <ThemeNavigationLink searchParams={search} className={styles.action} href={themeDetailHref(theme.id)}>Back to theme</ThemeNavigationLink>
        </div>
      </div>
      {hasVersionedFiles && <div className={styles.fileIndex}>
        <div className={styles.resultSummary}>
          <h2>File index</h2>
          <p>{(page - 1) * FILES_PER_PAGE + 1}–{(page - 1) * FILES_PER_PAGE + files.length} of {all.length} files</p>
        </div>
        <ul className={styles.sourceFiles}>{files.map(file => <li key={file.path}>
          <a href={file.href}><code>{file.path}</code></a>
          <span>{file.bytes.toLocaleString('en-US')} bytes</span>
          <a href={file.href} download aria-label={`Download ${file.path}`}>Download</a>
        </li>)}</ul>
        {pageCount > 1 && <nav className={styles.pagination} aria-label="Source file pages">
          {page > 1 && <ThemeNavigationLink searchParams={search} className={styles.action} href={paginationHref(page - 1)}>Previous files</ThemeNavigationLink>}
          <span>Page {page} of {pageCount}</span>
          {page < pageCount && <ThemeNavigationLink searchParams={search} className={styles.action} href={paginationHref(page + 1)}>Next files</ThemeNavigationLink>}
        </nav>}
      </div>}
    </section>}
  />;
}
