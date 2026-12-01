import { useEffect, useRef } from 'react';
import { ArrowUpRight, Moon, Sun } from 'lucide-react';
import { Button } from './components/ui/button';
import { appearanceHref, type ThemeMode } from './theme';
import { version } from '../package.json';

const sourceUrl = import.meta.env.VITE_REPOSITORY_URL || 'https://github.com/pranav256/eidova-website';
const mcpSourceUrl = import.meta.env.VITE_MCP_REPOSITORY_URL || 'https://github.com/pranav256/eidova-mcp';
const links = [['/', 'Home'], ['/playground', 'Playground'], ['/resources', 'Resources'], ['/docs', 'Docs']];

function BrandMark() {
  return <svg className="brand-mark" width="28" height="28" viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">
    <rect width="64" height="64" rx="20" fill="var(--action)" />
    <path d="M12 10H54L44 20H24V27H48L38 37H24V44H54L44 54H12Z" fill="currentColor" />
  </svg>;
}

export function SiteHeader({ theme, onToggleTheme }: { theme: ThemeMode; onToggleTheme: () => void }) {
  const currentPath = window.location.pathname.replace(/\/$/, '') || '/';
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!header.current) return;
    const resize = new ResizeObserver(() => document.documentElement.style.setProperty('--site-header-height', header.current!.getBoundingClientRect().height + 'px'));
    resize.observe(header.current);
    return () => resize.disconnect();
  }, []);
  const destinations = links.map(([href, label]) => <a key={href} href={appearanceHref(href)} aria-current={href === currentPath ? 'page' : undefined} onClick={() => { if (menu.current) menu.current.open = false; }}>{label}</a>);
  return <header ref={header} className="site-header"><div className="header-inner">
    <a className="wordmark" href={appearanceHref('/')} title="Eidova home"><BrandMark />Eidova<span className="brand-caption">Design tools for agents</span></a>
    <nav className="desktop-navigation" aria-label="Main navigation">{destinations}</nav>
    <div className="header-actions"><Button className="theme-toggle" variant="ghost" size="icon" onClick={onToggleTheme} aria-label={'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode'}>{theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}</Button><a className="connect-link" href={appearanceHref('/docs#quick-start')}>Connect agent <ArrowUpRight aria-hidden="true" /></a></div>
    <details ref={menu} className="mobile-menu" onKeyDown={event => { if (event.key === 'Escape' && menu.current?.open) { menu.current.open = false; menu.current.querySelector('summary')?.focus(); event.preventDefault(); } }}><summary>Menu</summary><nav aria-label="Mobile navigation">{destinations}<a href={appearanceHref('/docs#quick-start')}>Connect agent</a></nav></details>
  </div></header>;
}

export function SiteFooter() {
  const columns: [string, [string, string, boolean?][]][] = [
    ['Explore', [['/playground', 'Playground'], ['/resources', 'Resources'], ['/docs', 'Docs']]],
    ['For agents', [['/docs#quick-start', 'Connect a client'], ['/AGENTS.md', 'AGENTS.md starter', true], ['/llms.txt', 'llms.txt', true]]],
    ['Source', [[sourceUrl, 'Website code', true], [mcpSourceUrl, 'MCP server code', true], [sourceUrl + '/blob/main/LICENSE', 'MIT License', true]]],
  ];
  return <footer className="site-footer">
    <div className="footer-top">
      <p className="footer-statement">Design tools for coding agents. Open source, one MCP connection.</p>
      {columns.map(([title, items]) => <nav key={title} aria-label={title}><h2>{title}</h2><ul>{items.map(([href, label, external]) => <li key={label}><a href={external ? href : appearanceHref(href)}>{label}{external && href.startsWith('http') && <ArrowUpRight aria-hidden="true" />}</a></li>)}</ul></nav>)}
    </div>
    <svg className="footer-wordmark" viewBox="0 0 1000 232" aria-hidden="true" focusable="false"><text x="0" y="226" textLength="1000" lengthAdjust="spacingAndGlyphs">Eidova</text></svg>
    <p className="footer-meta"><span>v{version}</span>Built by <a href="https://pranav256.vercel.app" target="_blank" rel="noopener noreferrer">Pranav PK</a></p>
  </footer>;
}

