import { useEffect, useRef } from 'react';
import { ArrowUpRight, Moon, Sun } from 'lucide-react';
import { Button } from './components/ui/button';
import { appearanceHref, type ThemeMode } from './theme';
import { version } from '../package.json';

const sourceUrl = import.meta.env.VITE_REPOSITORY_URL || 'https://github.com/pranav256/eidova-website';
const mcpSourceUrl = import.meta.env.VITE_MCP_REPOSITORY_URL || 'https://github.com/pranav256/eidova-mcp';
const links = [['/', 'Home'], ['/playground', 'Playground'], ['/resources', 'Resources'], ['/docs', 'Docs']];

function BrandMark() {
  return <svg className="brand-mark" width="28" height="28" viewBox="0 0 256 256" fill="none" aria-hidden="true" focusable="false">
    <rect width="256" height="256" rx="80" fill="var(--action)" />
      <path d="M128 41.5103C175.765 41.5103 214.486 80.2314 214.486 127.997C214.486 175.762 175.765 214.483 128 214.483H53.0203C46.6517 214.483 41.5136 209.347 41.5134 202.978V127.997C41.5135 80.2315 80.2347 41.5103 128 41.5103ZM128 58.8071C89.7879 58.8074 58.8114 89.7847 58.8113 127.997C58.8113 166.209 89.7878 197.186 128 197.186C166.212 197.186 197.189 166.209 197.189 127.997C197.189 89.7845 166.212 58.8071 128 58.8071Z" fill="currentColor" />
      <path d="M122.611 168.596L96.243 99.2061C95.3896 96.9605 97.5829 94.7589 99.8136 95.6219L169.236 122.48C172.093 123.585 171.306 127.85 168.245 127.85H127.952V167.604C127.952 170.687 123.705 171.475 122.611 168.596Z" fill="currentColor" />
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

