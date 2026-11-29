import { ArrowUpRight } from 'lucide-react';
import { Button } from './components/ui/button';
import { QuickStart } from './QuickStart';
import { CopyButton } from './components/CopyButton';
import { SiteHeader, SiteFooter } from './SiteLayout';
import { appearanceHref, useAppearance } from './theme';
import './home.css';

const firstTask = 'Improve this screen. Keep my brand.';
const paths = [
  { href: '/playground', title: 'Playground', description: 'Try components and compare themes.' },
  { href: '/resources', title: 'Resources', description: 'Browse original source and licenses.' },
  { href: '/docs', title: 'Docs', description: 'Connect a client, build, and review.' },
];

export function App() {
  const { theme, toggleTheme } = useAppearance();
  return <>
    <a className="skip-link" href="#main">Skip to main content</a>
    <SiteHeader theme={theme} onToggleTheme={toggleTheme} />
    <main id="main" className="home-main" tabIndex={-1}>
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-copy">
          <h1 id="home-title">Your agent’s<br /><em>design toolkit.</em></h1>
          <p className="home-lead">Components, guidance, and review for coding agents.</p>
          <div className="home-actions"><Button asChild><a href="#connect">Connect your agent</a></Button><Button asChild variant="outline"><a href={appearanceHref('/playground')}>Open playground <ArrowUpRight aria-hidden="true" /></a></Button></div>
        </div>
        <aside className="home-first-task" aria-labelledby="first-task-title">
          <p className="home-panel-label"><span aria-hidden="true" className="connection-dot" /> FIRST TASK</p>
          <h2 id="first-task-title">Start here.</h2>
          <pre tabIndex={0} aria-label="First task prompt"><code>{firstTask}</code></pre>
          <CopyButton value={firstTask} variant="outline">Copy prompt</CopyButton>
        </aside>
      </section>
      <section id="explore" className="home-section" aria-labelledby="explore-title">
        <div className="home-section-heading"><h2 id="explore-title">Explore Eidova.</h2><p>Three ways to start.</p></div>
        <div className="home-paths">{paths.map(path => <a className="home-path" href={appearanceHref(path.href)} key={path.href}><h3>{path.title}</h3><p>{path.description}</p></a>)}</div>
      </section>
      <section id="connect" className="home-section home-connect" aria-labelledby="connect-title">
        <div className="home-section-heading"><p className="site-eyebrow">CONNECT</p><h2 id="connect-title">Connect once.</h2><p>Use Model Context Protocol (MCP) to connect your client.</p><a className="text-link" href={appearanceHref('/docs#quick-start')}>Setup help <ArrowUpRight aria-hidden="true" /></a></div>
        <div className="home-setup"><QuickStart /></div>
      </section>
    </main>
    <SiteFooter />
  </>;
}
