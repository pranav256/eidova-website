import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type SyntheticEvent } from 'react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Textarea } from './components/ui/textarea';
import { appearanceHref, catalogThemes, pageThemeOwners, useAppearance, type ThemeMode } from './theme';
import families from './design-families.json';
import { ResourceLibrary, ResourcePreview } from './ResourceLibrary';
import toolData from './showcase-data.json';
import { designSystems, resolveDesignSystemId, resourceLibrary as resourceCatalog } from './design-catalog';
import { CopyButton } from './components/CopyButton';
import { PageThemePicker } from './PageThemePicker';
import { version } from '../package.json';
import { ArrowDown, ArrowUpRight, Search } from 'lucide-react';
import { createThemeSimilarityIndex, themeSimilarityMethod } from './theme-similarity';
import { downloadText, themeHtml } from './theme-html';
import { MotionExamples } from './MotionExamples';

type Theme = { id: string; title: string; description: string; primaryColor?: string; font?: string; componentCount: number; personality?: string[] };
type CatalogState = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; themes: Theme[] };
type Scheme = 'all' | 'light' | 'dark';
const featuredIds = families.map(family=>family.representative).filter(id=>Object.hasOwn(catalogThemes,id));
const familyFor=(id:string)=>families.find(family=>Object.hasOwn(catalogThemes,family.representative)&&(family.representative===id||family.variants.includes(id)));
function readPreview() {
  const params = new URLSearchParams(window.location.search);
  return resolveDesignSystemId(params.get('preview'));
}
const sourceUrl = import.meta.env.VITE_REPOSITORY_URL || 'https://github.com/pranav256/eidova-website';
const serviceSourceUrl = import.meta.env.VITE_MCP_REPOSITORY_URL || 'https://github.com/pranav256/eidova-mcp';
const endpoint = import.meta.env.VITE_MCP_URL || 'https://eidova-mcp.vercel.app/mcp';
const catalogUrl = import.meta.env.VITE_CATALOG_URL || '/api/catalog';
const registryOrigin = (import.meta.env.VITE_REGISTRY_ORIGIN || 'https://eidova-mcp.vercel.app').replace(/\/$/, '');
const themeCount = Object.keys(catalogThemes).length;
const similarity = createThemeSimilarityIndex(catalogThemes);
const distinctThemeCount = Object.keys(catalogThemes).filter(id => pageThemeOwners[id] === id).length;
const themePageSize = 12;
const designSystemIds = new Set(Object.values(designSystems).filter(system => system.resource).map(system => system.id));
const themePreviewUrl = (id: string) => {
  const family = familyFor(id);
  if (family) return '/?specimen=' + encodeURIComponent(family.representative);
  if (!catalogThemes[id].sourcePreviewUrl) return '/?preview=' + encodeURIComponent(id);
  const url = new URL(catalogThemes[id].sourcePreviewUrl!, window.location.origin);
  return url.pathname + url.search;
};
const currentPath = window.location.pathname.replace(/\/$/, '') || '/';
const navigationHome = currentPath === '/' ? '' : '/';
const clientOptions = ['Codex', 'Claude Code', 'Claude Desktop', 'Cursor', 'VS Code', 'Server URL'];
const toolGroups = [
  { number: '01', title: 'Start with a foundation.', description: 'Choose a system. Give your agent its tokens and real React component source.', tools: ['find-design-system', 'get-design-system-kit'] },
  { number: '02', title: 'Make informed choices.', description: 'Load guidance for the screen you are building, from layout to forms and navigation.', tools: ['get-ui-principle', 'get-ux-principle'] },
  { number: '03', title: 'Review what you ship.', description: 'Check the copy and code. Measure the spacing in your rendered interface.', tools: ['check-comprehension', 'inspect-spacing'] },
];

function readCatalog(value: unknown): Theme[] {
  const items = Array.isArray(value) ? value : (value as { systems?: unknown })?.systems;
  if (!Array.isArray(items)) throw new Error('The catalog response could not be read.');
  return items.filter((item): item is Theme => item && typeof item.id === 'string' && Object.hasOwn(catalogThemes, item.id) && typeof item.title === 'string' && typeof item.componentCount === 'number');
}
function readSearch() {
  const params = new URLSearchParams(window.location.search);
  const appearance = params.get('appearance');
  return { query: params.get('q') || '', scheme: (appearance === 'light' || appearance === 'dark' ? appearance : 'all') as Scheme };
}
function paletteStyle(id: string, mode: ThemeMode): CSSProperties {
  const palette = catalogThemes[id]?.modes[mode];
  return { ...palette?.tokens, ...palette?.siteOverrides } as CSSProperties;
}
export function SiteHeader({ theme, onToggleTheme, pageThemePicker }: { theme: ThemeMode; onToggleTheme: () => void; pageThemePicker?: React.ReactNode }) {
  const appearance = useAppearance();
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const resize = new ResizeObserver(() => document.documentElement.style.setProperty('--site-header-height', element.getBoundingClientRect().height + 'px'));
    resize.observe(element);
    return () => resize.disconnect();
  }, []);
  const links = [[navigationHome+'#themes', 'Themes'], ['/resources', 'Resources'], [navigationHome+'#tools', 'Tools'], ['/docs', 'Docs'], ['/showcase', 'Showcase'], [navigationHome+'#connect', 'Connect']];
  const destinations = links.map(([href, label]) => <a key={label} href={appearanceHref(href)} aria-current={href === currentPath ? 'page' : undefined} onClick={() => { if (menu.current) menu.current.open = false; }}>{label}</a>);
  return <header ref={header} className="site-header"><div className="header-inner">
    <a className="wordmark" href={appearanceHref(navigationHome+'#main')} aria-label="Eidova home"><img className="brand-mark" src="/logo.svg" width={40} height={40} alt="" />Eidova</a>
    <nav className="desktop-navigation" aria-label="Main navigation">{destinations}</nav>
    <div className="header-actions">{pageThemePicker ?? <PageThemePicker mode={appearance.theme} value={appearance.pageTheme} onChange={appearance.selectPageTheme} />}<a className="source-link" href={sourceUrl}>Source code <ArrowUpRight aria-hidden="true" /></a><Button className="theme-toggle" variant="outline" size="sm" onClick={onToggleTheme} aria-label={'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode'}>{theme === 'dark' ? 'Light' : 'Dark'}</Button></div>
    <details ref={menu} className="mobile-menu" onKeyDown={event => { if (event.key === 'Escape' && menu.current?.open) { menu.current.open = false; menu.current.querySelector('summary')?.focus(); event.preventDefault(); } }}><summary>Menu</summary><nav aria-label="Main navigation"><div><p>Explore</p>{destinations.slice(0, 3)}</div><div><p>Get started</p>{destinations.slice(3)}</div></nav></details>
  </div></header>;
}
export function SiteFooter() {
  return <footer className="site-footer"><div className="footer-grid"><div><a className="wordmark" href={appearanceHref(navigationHome+'#main')}><img className="brand-mark" src="/logo.svg" width={40} height={40} alt="" />Eidova</a><p>Independent. Open source. Built for your agent. v{version}</p></div><nav aria-label="Footer navigation"><div><p>Get started</p><a href={appearanceHref(navigationHome+'#connect')}>Connect</a><a href={appearanceHref('/showcase')}>Showcase</a><a href={appearanceHref('/docs')}>Docs</a></div><div><p>Project</p><a href={sourceUrl}>Source</a><a href={registryOrigin + '/health'}>Status</a><a href={sourceUrl + '/blob/main/LICENSE'}>License</a></div></nav></div></footer>;
}
function fontLabel(value?: string) {
  const family = value?.split(',')[0].replace(/["']/g, '').trim();
  if (!family || /^(ui-|system-ui)/.test(family)) return 'System font';
  if (family.includes('--font-geist')) return 'Geist';
  if (family.includes('--font-inter')) return 'Inter';
  return family.replace(/\s+VF$/, ' Variable');
}

function designPrompt(id: string) {
  return `Use Eidova's "${id}" design system for this project. Read design://systems/${id}/design.md and merge its guidance with any existing DESIGN.md. Inspect the project, then call get-design-system-kit with target "react", designSystemId "${id}", and only the components needed. Preserve existing brand decisions. Build with real components and review source, copy and rendered spacing.`;
}

export function App() {
  const { theme, toggleTheme, pageTheme, selectPageTheme } = useAppearance();
  const [catalog, setCatalog] = useState<CatalogState>({ state: 'loading' });
  const [query, setQuery] = useState(() => readSearch().query);
  const [scheme, setScheme] = useState<Scheme>(() => readSearch().scheme);
  const [themeLimit, setThemeLimit] = useState(themePageSize);
  const [matchLimit, setMatchLimit] = useState(20);
  const [showHandoff, setShowHandoff] = useState(false);
  const [retry, setRetry] = useState(0);
  const [client, setClient] = useState(0);
  const [preview,setPreview]=useState<string|null>(readPreview);
  const [originalPreview,setOriginalPreview]=useState(false);
  const [htmlSource, setHtmlSource] = useState(false);
  const [inspectedTheme, setInspectedTheme] = useState(pageTheme ?? 'precision-light');
  const [liveView, setLiveView] = useState<'interface' | 'motion'>('interface');
  const previewFamily=preview?familyFor(preview):null;
  const previewDialog=useRef<HTMLDialogElement>(null);
  const previewTrigger=useRef<HTMLButtonElement|null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const htmlFrame = useRef<HTMLIFrameElement>(null);
  const sampleHtml = useMemo(() => preview ? themeHtml(catalogThemes[preview], catalogThemes[preview].scheme) : '', [preview]);
  const selectedEndpoint=endpoint.replace(/\/$/,'');
  const setup=client===0?'codex mcp add eidova --url '+selectedEndpoint:client===1?'claude mcp add --transport http eidova '+selectedEndpoint:client===3?JSON.stringify({mcpServers:{'eidova':{url:selectedEndpoint}}},null,2):client===4?JSON.stringify({servers:{'eidova':{type:'http',url:selectedEndpoint}}},null,2):selectedEndpoint;
  const setupDescription=client<2?'Run this command in your terminal.':client===3?'Save this in .cursor/mcp.json.':client===4?'Save this in .vscode/mcp.json.':client===2?'In Settings → Connectors, add a custom connector with this URL.':'Choose Streamable HTTP in your MCP client.';
  const copyLabel=client<2?'Copy '+clientOptions[client]+' command':client===3||client===4?'Copy configuration':'Copy server URL';

  useEffect(() => {
    const target = window.location.hash.slice(1);
    if (target) document.getElementById(target)?.scrollIntoView();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    setCatalog({ state: 'loading' });
    fetch(catalogUrl, { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error('The catalog is temporarily unavailable.'); return response.json(); })
      .then(value => { if (!disposed) setCatalog({ state: 'ready', themes: readCatalog(value) }); })
      .catch(error => { if (!disposed) setCatalog({ state: 'error', message: controller.signal.aborted ? 'The catalog took too long to load. Try again.' : error instanceof Error ? error.message : 'The catalog could not load.' }); })
      .finally(() => window.clearTimeout(timeout));
    return () => { disposed = true; window.clearTimeout(timeout); controller.abort(); };
  }, [retry]);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (query) url.searchParams.set('q', query); else url.searchParams.delete('q');
    if (scheme !== 'all') url.searchParams.set('appearance', scheme); else url.searchParams.delete('appearance');
    window.history.replaceState(null, '', url);
  }, [query, scheme]);
  useEffect(() => {
    setThemeLimit(themePageSize);
    setMatchLimit(20);
  }, [query, scheme]);
  useEffect(() => {
    const restore = () => { const search = readSearch(); setQuery(search.query); setScheme(search.scheme); setPreview(readPreview()); };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  useEffect(() => {
    setShowHandoff(false);
    setOriginalPreview(false);
    setHtmlSource(false);
    const url = new URL(window.location.href);
    if (preview) url.searchParams.set('preview', preview); else url.searchParams.delete('preview');
    window.history.replaceState(null, '', url);
    const dialog = previewDialog.current;
    if (!dialog) return;
    if (preview) { if (!dialog.open) dialog.showModal(); document.getElementById('component-preview-title')?.focus(); }
    else if (dialog.open) dialog.close();
  }, [preview]);
  useEffect(() => {
    const closeFromSample = (event: MessageEvent) => {
      if (event.source === htmlFrame.current?.contentWindow && event.data?.type === 'eidova-theme-preview-escape') setPreview(null);
    };
    window.addEventListener('message', closeFromSample);
    return () => window.removeEventListener('message', closeFromSample);
  }, []);

  const filtered = useMemo(() => {
    if (catalog.state !== 'ready') return [];
    const exactQuery = query.trim().toLowerCase();
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return catalog.themes.filter(item => {
      const family=familyFor(item.id);
      const text = [item.id, item.title, item.description, item.font, family?.title, family?.description, ...(family?.useCases || []), ...(item.personality || [])].join(' ').toLowerCase();
      return (words.length > 0 || pageThemeOwners[item.id] === item.id) && words.every(word => text.includes(word)) && (scheme === 'all' || catalogThemes[item.id]?.scheme === scheme);
    }).sort((a, b) => {
      const aExact = a.id === exactQuery || a.title.toLowerCase() === exactQuery;
      const bExact = b.id === exactQuery || b.title.toLowerCase() === exactQuery;
      const aIndex = featuredIds.indexOf(a.id), bIndex = featuredIds.indexOf(b.id);
      return Number(bExact) - Number(aExact) || (aIndex < 0 ? 99 : aIndex) - (bIndex < 0 ? 99 : bIndex) || a.title.localeCompare(b.title);
    });
  }, [catalog, query, scheme]);
  useEffect(() => {
    if (filtered[0]) setInspectedTheme(filtered[0].id);
  }, [filtered]);
  const visible = filtered.slice(0, themeLimit);
  const liveTheme = visible.some(item => pageThemeOwners[item.id] === pageThemeOwners[inspectedTheme]) ? inspectedTheme : visible[0]?.id;
  const liveHtml = useMemo(() => liveTheme ? themeHtml(catalogThemes[liveTheme], catalogThemes[liveTheme].scheme) : '', [liveTheme]);
  const matchingPairs = useMemo(() => {
    if (!query.trim() && scheme === 'all') return similarity.pairs;
    const ids = new Set(query.trim() ? filtered.map(item => item.id) : Object.keys(catalogThemes).filter(id => scheme === 'all' || catalogThemes[id].scheme === scheme));
    return similarity.pairs.filter(pair => ids.has(pair.a) || ids.has(pair.b));
  }, [filtered, query, scheme]);
  function openPreview(id: string, trigger: HTMLButtonElement) { if (!preview) previewTrigger.current = trigger; setPreview(id); }
  function resetSearch() { setQuery(''); setScheme('all'); searchInput.current?.focus(); }
  function tabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? clientOptions.length-1 : (index + (event.key === 'ArrowRight' ? 1 : clientOptions.length-1)) % clientOptions.length;
    setClient(next); document.getElementById('client-tab-' + next)?.focus();
  }
  function previewLoaded(event: SyntheticEvent<HTMLIFrameElement>) {
    const doc = event.currentTarget.contentDocument;
    // Keyboard events inside the iframe cannot reach the outer dialog.
    doc?.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !event.defaultPrevented && !doc.querySelector('[role="dialog"][data-state="open"], dialog[open]')) {
        event.preventDefault(); setPreview(null);
      }
    });
  }

  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <SiteHeader theme={theme} onToggleTheme={toggleTheme} pageThemePicker={<PageThemePicker mode={theme} value={pageTheme} onChange={selectPageTheme} />} />

    <main id="main" className="marketing-main" tabIndex={-1}>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title"><span>Design systems,</span><em>in real code.</em></h1>
          <p className="hero-description">{themeCount} themes with source files, components, practical guidance and interface reviews. One MCP connection.</p>
          <div className="hero-actions"><Button asChild size="lg"><a href="#themes">Explore the toolkit <ArrowDown aria-hidden="true" /></a></Button><a className="text-link" href="#connect">Connect your agent <ArrowUpRight aria-hidden="true" /></a></div>
          <dl className="hero-stats"><div><dt>Themes</dt><dd>{themeCount}</dd></div><div><dt>Resources</dt><dd>{resourceCatalog.entries.length}</dd></div><div><dt>MCP tools</dt><dd>{toolData.publicTools}</dd></div></dl>
          <p className="hero-note">Free. No account required.</p>
        </div>
      </section>
      <section className="themes section" id="themes" aria-labelledby="themes-title">
        <div className="section-heading"><div><h2 id="themes-title">A foundation <span>for every interface.</span></h2><p>{distinctThemeCount} distinct themes. Select a theme to see it live.</p></div><a className="text-link" href={appearanceHref('/showcase')}>Try the toolkit <ArrowUpRight aria-hidden="true" /></a></div>
        <div className="page-theme-controls"><p role="status">Page theme: <strong>{pageTheme ? catalogThemes[pageTheme].title : 'Eidova default'}</strong></p><Button variant="outline" onClick={() => { selectPageTheme(null); searchInput.current?.focus(); }} disabled={!pageTheme}>Restore default</Button>{pageTheme && <a className="text-link" href="#main">See the landing page <ArrowUpRight aria-hidden="true" /></a>}</div>
        <div className="catalog-toolbar">
          <div className="search-field"><Search className="search-symbol" aria-hidden="true" /><Input ref={searchInput} id="theme-search" type="search" aria-label="Search themes" placeholder="Search themes, styles, or fonts…" value={query} onChange={event => { setQuery(event.target.value); }} />{query && <Button variant="ghost" className="clear-search" aria-label="Clear search" onClick={() => { setQuery(''); searchInput.current?.focus(); }}>Clear</Button>}</div>
          <div className="scheme-filter" role="group" aria-label="Original theme appearance">{(['all', 'light', 'dark'] as const).map(value => <Button key={value} variant="ghost" aria-pressed={scheme === value} onClick={() => { setScheme(value); }}>{value === 'all' ? 'All themes' : value === 'light' ? 'Light base' : 'Dark base'}</Button>)}</div>
        </div>
        <p className="result-count" role="status">{catalog.state === 'ready' ? 'Showing ' + visible.length + ' of ' + filtered.length + ' themes' : catalog.state === 'loading' ? 'Loading themes…' : 'Catalog unavailable'}</p>
        {catalog.state === 'loading' && <div className="catalog-message" role="status">Loading the theme catalog…</div>}
        {catalog.state === 'error' && <div className="catalog-message" role="alert"><h3>The catalog could not load.</h3><p>{catalog.message}</p><Button variant="outline" onClick={() => { setRetry(value => value + 1); searchInput.current?.focus(); }}>Retry loading themes</Button></div>}
        {catalog.state === 'ready' && filtered.length === 0 && <div className="catalog-message"><h3>{query ? 'No themes match “' + query + '”.' : 'No themes match this filter.'}</h3><p>Try another name, or clear the search and appearance filter.</p><Button variant="outline" onClick={resetSearch}>Clear search and filters</Button></div>}
        {catalog.state === 'ready' && visible.length > 0 && <div className="theme-browser"><div className="theme-browser-list"><ul className="theme-list" id="theme-results">{visible.map(item => {
          const aliases = Object.keys(catalogThemes).filter(id => id !== item.id && pageThemeOwners[id] === pageThemeOwners[item.id]);
          const selected = liveTheme !== undefined && pageThemeOwners[liveTheme] === pageThemeOwners[item.id];
          return <li key={item.id} className="theme-row" data-inspected={selected || undefined}>
            <div className="theme-row-swatches" style={paletteStyle(item.id, catalogThemes[item.id].scheme)} aria-hidden="true"><i /><i /><i /><i /></div>
            <div className="theme-row-title"><h3><Button className="theme-inspect" variant="ghost" aria-label={'View theme: '+item.title} aria-pressed={selected} aria-controls="theme-live-preview" onClick={() => setInspectedTheme(item.id)}>{item.title}{selected&&<span aria-hidden="true">✓</span>}</Button></h3><p>{catalogThemes[item.id].scheme === 'dark' ? 'Dark' : 'Light'} · {fontLabel(item.font)}</p>{aliases.length > 0 && <details className="theme-aliases"><summary>{aliases.length} other {aliases.length === 1 ? 'name' : 'names'}</summary><ul>{aliases.map(id => <li key={id}><Button variant="ghost" aria-label={'View theme: '+catalogThemes[id].title} onClick={() => setInspectedTheme(id)}>{catalogThemes[id].title}</Button></li>)}</ul></details>}</div>
            <div className="theme-row-actions"><Button className="apply-theme" variant="ghost" aria-label={'Apply to site: '+item.title} aria-pressed={pageTheme !== null && pageThemeOwners[pageTheme]===pageThemeOwners[item.id]} onClick={() => { setInspectedTheme(item.id); selectPageTheme(item.id); }}>Apply</Button></div>
          </li>;
        })}</ul>{filtered.length > visible.length && <div className="catalog-more"><Button variant="outline" aria-controls="theme-results" onClick={()=>setThemeLimit(value=>value+themePageSize)}>Show more themes</Button><Button variant="ghost" aria-controls="theme-results" onClick={()=>setThemeLimit(filtered.length)}>Show all themes</Button></div>}</div>
        {liveTheme&&<aside className="theme-live-preview" id="theme-live-preview" aria-labelledby="live-preview-title"><div className="theme-live-heading"><div><p>Live preview</p><h3 id="live-preview-title" aria-live="polite" aria-atomic="true">{catalogThemes[liveTheme].title}</h3></div><div className="theme-live-tabs" role="group" aria-label="Live preview content"><Button variant="ghost" aria-pressed={liveView==='interface'} onClick={()=>setLiveView('interface')}>Interface</Button><Button variant="ghost" aria-pressed={liveView==='motion'} onClick={()=>setLiveView('motion')}>Motion</Button></div></div>
          <div className="theme-live-content" style={paletteStyle(liveTheme,catalogThemes[liveTheme].scheme)}>{liveView==='interface'?<iframe key={liveTheme} title={catalogThemes[liveTheme].title+' live HTML sample'} srcDoc={liveHtml} sandbox="allow-scripts allow-forms" />:<MotionExamples />}</div>
          <div className="theme-live-footer"><span>{liveView==='motion'?'Interactive motion examples':(catalogThemes[liveTheme].scheme==='dark'?'Dark':'Light')+' base · Standalone HTML'}</span><Button variant="outline" aria-label={'Preview & HTML: '+catalogThemes[liveTheme].title} aria-haspopup="dialog" onClick={event=>openPreview(liveTheme,event.currentTarget)}>Preview &amp; HTML <ArrowUpRight aria-hidden="true" /></Button></div>
        </aside>}</div>}
        {catalog.state === 'ready' && <details className="theme-comparison"><summary>Similar themes · 40% or more ({matchingPairs.length.toLocaleString()} pairs)</summary><p>{themeSimilarityMethod} Scores are estimates, not a percentage of visual identity. Exact matches share their effective tokens.</p><Button variant="outline" onClick={() => downloadText('eidova-similar-themes.csv', ['Theme A,Theme B,Estimated similarity,Exact palette,Accents,Surfaces,Text,Fonts,Corners', ...matchingPairs.map(pair => [catalogThemes[pair.a].title, catalogThemes[pair.b].title, pair.score, pair.exact, pair.breakdown.accents, pair.breakdown.surfaces, pair.breakdown.text, pair.breakdown.typography, pair.breakdown.corners].map(value => '"'+String(value).replaceAll('"','""')+'"').join(','))].join('\r\n'), 'text/csv;charset=utf-8')}>Download matching pairs (CSV)</Button><p>Search above to narrow these pairs.</p><div className="theme-comparison-table"><table><caption>Theme pairs with estimated token similarity of at least 40%</caption><thead><tr><th scope="col">Theme</th><th scope="col">Similar theme</th><th scope="col">Similarity</th></tr></thead><tbody>{matchingPairs.slice(0, matchLimit).map(pair => <tr key={pair.a+'/'+pair.b}><td><Button variant="ghost" onClick={event => openPreview(pair.a,event.currentTarget)}>{catalogThemes[pair.a].title}</Button></td><td><Button variant="ghost" onClick={event => openPreview(pair.b,event.currentTarget)}>{catalogThemes[pair.b].title}</Button></td><td>{pair.exact?'Same palette':pair.score+'%'}</td></tr>)}</tbody></table></div>{matchingPairs.length > matchLimit && <Button variant="outline" onClick={() => setMatchLimit(value => value + 20)}>Show more matches</Button>}</details>}
        <dialog ref={previewDialog} className="component-preview" id="component-preview" aria-labelledby="component-preview-title" onCancel={()=>setPreview(null)} onClose={()=>{setPreview(null);if(previewTrigger.current?.isConnected)previewTrigger.current.focus();else searchInput.current?.focus();}}><div className="section-heading"><div><h2 id="component-preview-title" tabIndex={-1}>{preview?catalogThemes[preview].title+' preview':'Component preview'}</h2><p>{originalPreview?previewFamily?preview!==previewFamily.representative?catalogThemes[preview!].title+' is a '+previewFamily.title+' variant. These are the family’s original components.':'Original family components. Changes here are sample data.':'Original source design with its own layout and components.':'A working HTML sample. Original font stacks use locally installed fonts and system fallbacks.'}</p></div><div className="preview-actions"><Button variant="outline" aria-expanded={showHandoff} aria-controls="theme-handoff" onClick={()=>setShowHandoff(value=>!value)}>{showHandoff?'Hide setup':'Use theme'}</Button><Button variant="outline" onClick={()=>setPreview(null)}>Close preview</Button></div></div>{preview&&<div className={showHandoff?"preview-workspace with-handoff":"preview-workspace"} id="theme-preview-content">
          <div className="theme-preview-main"><div className="preview-view-controls" role="group" aria-label="Preview format"><Button variant="outline" aria-pressed={!originalPreview&&!htmlSource} onClick={()=>{setOriginalPreview(false);setHtmlSource(false);}}>HTML sample</Button><Button variant="outline" aria-pressed={htmlSource} onClick={()=>{setOriginalPreview(false);setHtmlSource(true);}}>HTML source</Button>{(previewFamily||catalogThemes[preview].sourcePreviewUrl)&&<Button variant="outline" aria-pressed={originalPreview} onClick={()=>{setOriginalPreview(true);setHtmlSource(false);}}>{previewFamily?'Original components':'Original design'}</Button>}<Button variant="ghost" onClick={()=>downloadText(preview+'.html',sampleHtml,'text/html;charset=utf-8')}>Download HTML</Button></div>
          {htmlSource?<div className="theme-html-source"><CopyButton value={sampleHtml}>Copy HTML</CopyButton><pre tabIndex={0} aria-label={catalogThemes[preview].title+' HTML source'}>{sampleHtml}</pre></div>:!originalPreview?<iframe ref={htmlFrame} key={preview} title={catalogThemes[preview].title+' HTML sample'} className="theme-runtime-preview" srcDoc={sampleHtml} sandbox="allow-scripts allow-forms" />:previewFamily?<iframe key={preview} title={previewFamily.title+' component preview'} className="specimen-frame" src={themePreviewUrl(preview)} onLoad={previewLoaded} />:<div className="theme-source-preview"><ResourcePreview key={preview} url={themePreviewUrl(preview)} type="html" name={catalogThemes[preview].title} onClose={()=>setPreview(null)} /></div>}
          <details className="theme-related" key={'related-'+preview}><summary>Similar to {catalogThemes[preview].title} · {similarity.matches(preview).length} matches at 40% or more</summary><p>Estimated palette, font and corner overlap. Original layouts and imagery are not compared.</p><ul>{similarity.matches(preview).map(match=><li key={match.id}><Button variant="ghost" onClick={event=>openPreview(match.id,event.currentTarget)}>{match.title}</Button><span>{match.exact?'Same palette':match.score+'%'}</span></li>)}</ul></details></div>
          <section className="theme-handoff" id="theme-handoff" aria-labelledby="theme-handoff-title" hidden={!showHandoff}>
            <h3 id="theme-handoff-title">Use {catalogThemes[preview].title}</h3>
            <Button aria-pressed={pageTheme===preview} onClick={()=>selectPageTheme(preview)}>Apply to site</Button>
            {previewFamily?<dl className="theme-suitability"><div><dt>Best for</dt><dd>{previewFamily.useCases.join(', ')}.</dd></div><div><dt>Consider</dt><dd>{previewFamily.tradeoff}</dd></div></dl>:<p>Original theme tokens and shared React controls adapted to this palette. Preserve the included {catalogThemes[preview].license} license.</p>}
            <a className="text-link" href={registryOrigin+'/registry/'+encodeURIComponent(preview)+'/globals.json'}>View values <ArrowUpRight aria-hidden="true" /></a>
            {designSystemIds.has(preview)&&<a className="text-link" href={appearanceHref('/resources?kind=design-systems&resource='+encodeURIComponent(preview))}>Read source files <ArrowUpRight aria-hidden="true" /></a>}
            {(previewFamily||catalogThemes[preview].sourcePreviewUrl)&&<a className="text-link" href={themePreviewUrl(preview)} target="_blank" rel="noreferrer">Open original preview <ArrowUpRight aria-hidden="true" /></a>}
            <div className="handoff-prompt"><CopyButton value={designPrompt(preview)}>Copy agent prompt</CopyButton><details><summary>Project instructions</summary><Textarea aria-label="Agent prompt" value={designPrompt(preview)} rows={8} readOnly spellCheck={false} onFocus={event=>event.target.select()} /><div className="handoff-download"><a className="text-link" href={'/api/design-systems/'+encodeURIComponent(preview)+'/design.md'} download="DESIGN.md">Download DESIGN.md <ArrowDown aria-hidden="true" /></a><p>Save colors and rules with your project.</p></div></details></div>
          </section>
        </div>}</dialog>
        <p className="catalog-note">Page themes are saved in your browser and URL. <a href={appearanceHref('/resources?kind=design-systems')}>Original files and theme licenses</a>.</p>
      </section>

      <ResourceLibrary />

      <section className="workflow section" id="tools" aria-labelledby="tools-title">
        <div className="section-heading"><div><p className="site-eyebrow">03 / The workflow</p><h2 id="tools-title">Built with intent</h2><p>Choose a foundation. Build with source. Review what ships.</p></div><span className="section-aside">Choose. Build. Review.</span></div>
        <div className="workflow-grid">{toolGroups.map(group => <article className="workflow-item" key={group.number}><span className="step-number">{group.number}<span aria-hidden="true"> /</span></span><h3>{group.title}</h3><p>{group.description}</p><div className="tool-names">{group.tools.map(tool => <code key={tool}>{tool}</code>)}</div></article>)}</div>
      </section>

      <section className="connection-section" aria-label="Connect your agent">
        <div className="connection-copy"><p className="site-eyebrow">04 / Connect</p><h2>Put it to work</h2><p>Choose your client. Copy the setup. Ask your agent to build with Eidova.</p></div>
        <section className="config-panel" id="connect" aria-labelledby="connect-title">
          <div className="installation-heading"><h2 id="connect-title">Install Eidova</h2><p>Choose your client, copy the setup, and connect.</p></div>
          <div className="client-tabs" role="tablist" aria-label="Connection format">{clientOptions.map((label, index) => <Button key={label} id={'client-tab-' + index} role="tab" variant="ghost" aria-selected={client === index} aria-controls={client === index ? 'client-panel-' + index : undefined} tabIndex={client === index ? 0 : -1} onClick={() => setClient(index)} onKeyDown={event => tabKey(event, index)}>{label}</Button>)}</div>
          <div className="client-panel" id={'client-panel-' + client} role="tabpanel" aria-labelledby={'client-tab-' + client} tabIndex={0} key={client}>
            <p className="config-description">{setupDescription}</p>
            {client === 2||client===5 ? <Textarea id="mcp-endpoint" className="endpoint-input" aria-label="MCP server URL" value={selectedEndpoint} rows={2} readOnly spellCheck={false} onFocus={event => event.target.select()} /> : <pre><code>{setup}</code></pre>}
            <CopyButton value={setup}>{copyLabel}</CopyButton>
            <div className="config-footnote"><span aria-hidden="true">↳</span><p>{client<2?'Start a new client session after adding the server.':client===3||client===4?'Save the configuration and reload your client.':'Paste the URL into your client and connect.'}</p></div>
          </div>
          <p className="tool-options">All {toolData.publicTools} public tools are included in one connection.</p>
        </section>

      </section>
      <div className="platform-strip"><span>Built for the tools you already use.</span><div><span>Codex</span><span>Cursor</span><span>Claude Code</span><span className="platform-more">and other MCP clients</span></div></div>

      <section className="getting-started section" id="first-task" aria-labelledby="first-task-title">
        <div className="connect-copy"><h2 id="first-task-title">One connection.<br />Your next starting point.</h2><p>Add Eidova through MCP. No account required.</p><a className="text-link" href={serviceSourceUrl + '#run-locally'}>Prefer to run locally? <span aria-hidden="true">↗</span></a></div>
        <div><ol className="setup-steps"><li><span>01</span><div><strong>Add the server.</strong><p>Choose your client's setup format.</p></div></li><li><span>02</span><div><strong>Ask your agent to use Eidova.</strong><p>Choose a theme. Build. Review.</p></div></li></ol><details className="first-tasks"><summary>Try a first task</summary><ul><li>Find a distinctive design family for this screen and install only the components it needs.</li><li>Use my existing brand and improve this form.</li><li>Review this screen's copy, code and measured spacing.</li></ul></details></div>
      </section>

      <section className="ownership section" aria-labelledby="ownership-title"><div><h2 id="ownership-title">Open source.<br />On your terms.</h2></div><div><p>Run it on your machine or self-host. Read the source, adapt the registry, and edit the guidance.</p><p>Public access depends on hosting capacity. Hosted AI generation and vendor account services are outside this project.</p><a className="text-link" href={serviceSourceUrl}>Read the setup guide <span aria-hidden="true">↗</span></a></div></section>
    </main>
    <SiteFooter />
  </>;
}
