import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { Button } from './components/ui/button';
import { QuickStart } from './QuickStart';
import { CopyButton } from './components/CopyButton';
import { SiteHeader, SiteFooter } from './SiteLayout';
import { appearanceHref, catalogThemes, useAppearance } from './theme';
import { defaultDesignSystemId } from './design-catalog';
import './home.css';

const stats = __EIDOVA_STATS__;
const firstTask = 'Use Eidova to build an original website for my product. Start with a website blueprint for composition, typography, imagery and motion. Implement it, then review desktop and mobile. Keep my brand.';
const featured = [
  { id: '3lhe3e6', name: 'Eidova Halo Studio', caption: 'A studio portfolio with an orbiting halo of project cards and a flat gallery mode.' },
  { id: '40ga8dy', name: 'Eidova Letterplay', caption: 'An interactive type specimen with character controls.' },
  { id: 'cv7a3zm', name: 'Eidova Object Broadcast', caption: 'A dark showreel of object studies and project dialogs.' },
  { id: 'e6q54iq', name: 'Eidova Interface Lab', caption: 'Motion studies with draggable tiles and live canvases.' },
  { id: 'i50sj5g', name: 'Eidova Design Almanac', caption: 'An editorial almanac with a year-by-year timeline.' },
  { id: 'xm2fobf', name: 'Eidova Local Coordinates', caption: 'A bright portfolio with oversized type and glossy artwork.' },
  { id: 'mi01tni', name: 'Eidova Glyphdesk', caption: 'A monospace specimen with a glyph inspector.' },
  { id: 'ivwtfzo', name: 'Eidova Tiny Desk', caption: 'A quiet studio page with a searchable collection.' },
  { id: 'lzxaebw', name: 'Eidova Meterbook', caption: 'A dark field guide with chapter navigation.' },
  { id: 'z8hjzvs', name: 'Eidova Personal Ledger', caption: 'A personal site with an isometric room and demos.' },
  { id: 'zpouyfj', name: 'Eidova Personal Objects', caption: 'A light personal site with a stamp avatar and writing.' },
];
const wallColumns = [0, 4, 7].map(offset => [...featured.slice(offset), ...featured.slice(0, offset)]);
const steps = [
  { title: 'Connect once', text: 'Add one server URL to your coding client. Every public tool comes with it.' },
  { title: 'Pick a direction', text: 'Your agent finds a website theme or turns your brief into a blueprint.' },
  { title: 'Build and review', text: 'It adapts the HTML, CSS and JavaScript in your project, then checks the rendered result.' },
];
const session: [kind: 'prompt' | 'call' | 'result' | 'note', text: string][] = [
  ['prompt', 'Build a launch page for my type foundry. Keep our brand.'],
  ['call', 'find-website-theme  query: "type specimen, playful"'],
  ['result', 'Eidova Letterplay, Eidova Glyphdesk, 4 more'],
  ['call', 'get-website-theme  themeId: "recent-40ga8dy"'],
  ['result', 'index.html, CSS, JavaScript, fonts, licenses'],
  ['call', 'get-website-blueprint  direction: "typographic"'],
  ['result', 'Sections, type scale, imagery and motion plan'],
  ['note', 'Agent edits the project and renders 390 and 1440 px'],
  ['call', 'review-ui-code, inspect-spacing, check-comprehension'],
  ['result', 'Findings with locations and fixes'],
];
const themeHref = (id: string) => appearanceHref(`/resources?resource=recent-${id}&resource-kind=design-templates&view=preview`);
const palettes = Object.values(catalogThemes).sort((a, b) => a.id === defaultDesignSystemId ? -1 : b.id === defaultDesignSystemId ? 1 : a.title.localeCompare(b.title));

function ThemeWall() {
  const [paused, setPaused] = useState(false);
  return <div className="theme-wall" data-paused={paused || undefined}>
    <div className="theme-wall-mask" aria-hidden="true"><div className="theme-wall-stage">
      {wallColumns.map((column, index) => <div className="theme-wall-column" key={index}>
        <div className="theme-wall-track">{[...column, ...column].map((theme, position) => <img key={position} src={`/themes/recent-${theme.id}.webp`} alt="" width="960" height="600" decoding="async" loading={position < 3 ? 'eager' : 'lazy'} />)}</div>
      </div>)}
    </div></div>
    <Button className="theme-wall-toggle" variant="outline" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}{paused ? 'Play motion' : 'Pause motion'}</Button>
  </div>;
}

function AgentSession() {
  const panel = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!panel.current || !('IntersectionObserver' in window)) { setShown(true); return; }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setShown(true); observer.disconnect(); } }, { threshold: .35 });
    observer.observe(panel.current);
    return () => observer.disconnect();
  }, []);
  return <figure ref={panel} className="agent-session" data-shown={shown || undefined}>
    <figcaption><span className="agent-session-dots" aria-hidden="true"><i /><i /><i /></span>Example agent session</figcaption>
    <ol>{session.map(([kind, text], index) => <li key={index} className={'session-' + kind} style={{ '--line': index } as CSSProperties}><span className="session-marker" aria-hidden="true">{kind === 'prompt' ? '>' : kind === 'call' ? '→' : kind === 'result' ? '✓' : '·'}</span><span>{text}</span></li>)}</ol>
  </figure>;
}

function PaletteSpectrum({ mode, current }: { mode: 'light' | 'dark'; current: string }) {
  const [focused, setFocused] = useState<string | null>(null);
  const shown = catalogThemes[focused ?? current];
  return <div className="palette-spectrum" onMouseLeave={() => setFocused(null)}>
    <ul aria-label="Palettes">{palettes.map(palette => {
      const tokens = { ...palette.modes[mode].tokens, ...palette.modes[mode].siteOverrides };
      return <li key={palette.id}><a href={appearanceHref('/playground?page-theme=' + palette.id)} aria-label={'Try ' + palette.title + ' in the playground'} aria-current={palette.id === current ? 'true' : undefined} title={palette.title} onMouseEnter={() => setFocused(palette.id)} onFocus={() => setFocused(palette.id)} onBlur={() => setFocused(null)} style={{ '--swatch-bg': tokens['--background'], '--swatch-action': tokens['--action'] ?? tokens['--primary'], '--swatch-fg': tokens['--foreground'] } as CSSProperties} /></li>;
    })}</ul>
    <p className="palette-caption" aria-hidden="true"><span>{shown.title}</span>{shown.id === current ? 'Active on this site' : 'Open in the playground'}</p>
  </div>;
}

export function App() {
  const { theme, toggleTheme, pageTheme } = useAppearance();
  return <>
    <a className="skip-link" href="#main">Skip to main content</a>
    <SiteHeader theme={theme} onToggleTheme={toggleTheme} />
    <main id="main" className="home-main" tabIndex={-1}>
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-copy">
          <p className="home-kicker"><span aria-hidden="true" className="connection-dot" />Design MCP for coding agents</p>
          <h1 id="home-title">Build websites <span className="home-title-mark">worth looking at.</span></h1>
          <p className="home-lead">Eidova gives your coding agent website themes, design systems and review tools through one MCP connection.</p>
          <div className="home-actions">
            <Button asChild><a href="#connect">Connect your agent <ArrowRight aria-hidden="true" /></a></Button>
            <Button asChild variant="outline"><a href={appearanceHref('/resources?kind=website-themes')}>Browse {stats.websiteThemes} themes</a></Button>
          </div>
        </div>
        <ThemeWall />
      </section>

      <dl className="home-stats" aria-label="Library">
        <div><dt>Website themes</dt><dd>{stats.websiteThemes}</dd></div>
        <div><dt>Palettes</dt><dd>{stats.palettes}</dd></div>
        <div><dt>MCP tools</dt><dd>{stats.tools}</dd></div>
        <div><dt>Source packages</dt><dd>{stats.packages}</dd></div>
      </dl>

      <section className="home-section" aria-labelledby="themes-title">
        <div className="home-section-heading">
          <p className="site-eyebrow">01 / Website themes</p>
          <h2 id="themes-title">{stats.websiteThemes} websites your agent can start from.</h2>
          <p>Each theme is a working <code>index.html</code> with its own CSS, JavaScript, artwork and licenses. Preview one live, then ask your agent to adapt it.</p>
        </div>
        <ul className="theme-grid">
          {featured.map((item, index) => <li key={item.id} className={index === 0 ? 'theme-card theme-card-lead' : 'theme-card'}>
            <a href={themeHref(item.id)}>
              <span className="theme-card-image"><img src={`/themes/recent-${item.id}.webp`} alt="" width="960" height="600" loading="lazy" decoding="async" /></span>
              <span className="theme-card-text"><strong>{item.name}</strong><span>{item.caption}</span></span>
              <span className="theme-card-open">Preview <ArrowUpRight aria-hidden="true" /></span>
            </a>
          </li>)}
          <li className="theme-card theme-card-all"><a href={appearanceHref('/resources?kind=website-themes')}><strong>See all {stats.websiteThemes}</strong><span>Search every website theme, read its files and download the source.</span><ArrowRight aria-hidden="true" /></a></li>
        </ul>
      </section>

      <section className="home-section home-process" aria-labelledby="process-title">
        <div className="home-process-copy">
          <p className="site-eyebrow">02 / Workflow</p>
          <h2 id="process-title">From brief to built page.</h2>
          <ol className="home-steps">{steps.map((step, index) => <li key={step.title}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></li>)}</ol>
          <a className="text-link" href={appearanceHref('/docs#workflow')}>Read the workflow <ArrowUpRight aria-hidden="true" /></a>
        </div>
        <AgentSession />
      </section>

      <section className="home-section home-palettes" aria-labelledby="palettes-title">
        <div className="home-section-heading">
          <p className="site-eyebrow">03 / Design systems</p>
          <h2 id="palettes-title">{stats.palettes} palettes on the same components.</h2>
          <p>Pick one to apply it across this site in the playground.</p>
        </div>
        <PaletteSpectrum mode={theme} current={pageTheme ?? defaultDesignSystemId} />
      </section>

      <section id="connect" className="home-connect" aria-labelledby="connect-title">
        <div className="home-connect-copy">
          <p className="site-eyebrow">04 / Connect</p>
          <h2 id="connect-title">Connect once.</h2>
          <p>Add Eidova to your client through Model Context Protocol (MCP), then start a new chat with this task.</p>
          <div className="home-first-task">
            <pre tabIndex={0} aria-label="First task prompt"><code>{firstTask}</code></pre>
            <CopyButton value={firstTask} variant="outline">Copy prompt</CopyButton>
          </div>
          <a className="text-link" href={appearanceHref('/docs#quick-start')}>Setup help <ArrowUpRight aria-hidden="true" /></a>
        </div>
        <div className="home-setup"><QuickStart /></div>
      </section>
    </main>
    <SiteFooter />
  </>;
}
