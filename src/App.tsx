import { ArrowUpRight } from 'lucide-react';
import { Button } from './components/ui/button';
import { QuickStart } from './QuickStart';
import { CopyButton } from './components/CopyButton';
import { SiteHeader, SiteFooter } from './SiteLayout';
import { appearanceHref, useAppearance } from './theme';
import './home.css';

const firstTask = 'Use Eidova to improve this screen. Keep my brand and review the finished page.';
const paths = [
  { href: '/playground', title: 'Playground', description: 'Try all eight components, compare themes and fonts, and let your agent handle the build.', action: 'Try the components' },
  { href: '/resources', title: 'Resources', description: 'Browse original components, templates, and guidance with their source files and licenses.', action: 'Explore the library' },
  { href: '/docs', title: 'Docs', description: 'Connect your client, find a tool, and follow the build and review workflow.', action: 'Read the docs' },
];
const steps = [
  { title: 'Connect Eidova', description: 'Add the MCP connection to your coding client once. Your agent gets the design tools and source library.' },
  { title: 'Pick a theme, or skip it', description: 'Choose a theme you like, keep your existing brand, or let your agent find a suitable direction.' },
  { title: 'Describe what to build', description: 'Ask for the interface and interactions you want. Your agent finds the resources, writes the code, and checks the result.' },
];

export function App() {
  const { theme, toggleTheme } = useAppearance();
  return <>
    <a className="skip-link" href="#main">Skip to main content</a>
    <SiteHeader theme={theme} onToggleTheme={toggleTheme} />
    <main id="main" className="home-main" tabIndex={-1}>
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-copy">
          <p className="site-eyebrow">DESIGN TOOLS FOR AGENTS</p>
          <h1 id="home-title">Good design.<br /><em>Built right in.</em></h1>
          <p className="home-lead">Components, design guidance, and review tools for your coding agent.</p>
          <div className="home-actions"><Button asChild><a href={appearanceHref('/playground')}>Open playground <ArrowUpRight aria-hidden="true" /></a></Button><Button asChild variant="outline"><a href="#connect">Connect your agent</a></Button></div>
        </div>
        <aside className="home-first-task" aria-labelledby="first-task-title">
          <p className="home-panel-label"><span aria-hidden="true" className="connection-dot" /> ONE CONNECTION. YOUR NEXT PROJECT.</p>
          <h2 id="first-task-title">Start with a conversation.</h2>
          <pre tabIndex={0} aria-label="First task prompt"><code>{firstTask}</code></pre>
          <CopyButton value={firstTask} variant="outline">Copy prompt</CopyButton>
        </aside>
      </section>
      <div className="home-principles" aria-label="What Eidova provides"><span><b>01</b> Real component source</span><span><b>02</b> Guidance as you build</span><span><b>03</b> Review the result</span></div>
      <section id="explore" className="home-section" aria-labelledby="explore-title">
        <div className="home-section-heading"><p className="site-eyebrow">THE TOOLKIT</p><h2 id="explore-title">A better place to start.</h2><p>Try the components. Find the source. Bring it all into the editor you already use.</p></div>
        <div className="home-paths">{paths.map(path => <a className="home-path" href={appearanceHref(path.href)} key={path.href}><h3>{path.title}</h3><p>{path.description}</p><span className="home-path-action">{path.action}<ArrowUpRight aria-hidden="true" /></span></a>)}</div>
      </section>
      <section id="connect" className="home-section home-connect" aria-labelledby="connect-title">
        <div className="home-section-heading"><p className="site-eyebrow">CONNECT</p><h2 id="connect-title">Bring it into your next project.</h2><p>Eidova uses Model Context Protocol (MCP) to give your coding agent access to its design tools. Choose your client and copy the setup.</p><a className="text-link" href={appearanceHref('/docs#quick-start')}>Setup help and troubleshooting <ArrowUpRight aria-hidden="true" /></a></div>
        <div className="home-setup"><QuickStart /></div>
      </section>
      <section className="home-section home-workflow" aria-labelledby="workflow-title">
        <div className="home-section-heading"><p className="site-eyebrow">THE WORKFLOW</p><h2 id="workflow-title">From a starting point to something yours.</h2><p>Use the tools together, or take just what your project needs.</p></div>
        <ol className="home-steps">{steps.map((step, index) => <li key={step.title}><span aria-hidden="true">0{index + 1}</span><h3>{step.title}</h3><p>{step.description}</p></li>)}</ol>
      </section>
    </main>
    <SiteFooter />
  </>;
}
