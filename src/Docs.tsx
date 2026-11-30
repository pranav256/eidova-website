import { useMemo, useRef, useState } from 'react';
import { SiteHeader, SiteFooter } from './SiteLayout';
import { appearanceHref, catalogThemes, useAppearance } from './theme';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { CopyButton } from './components/CopyButton';
import toolData from './showcase-data.json';
import './docs.css';
import { QuickStart } from './QuickStart';

const source = (import.meta.env.VITE_MCP_REPOSITORY_URL || 'https://github.com/pranav256/eidova-mcp') + '/blob/main/docs/';
const localCommands = [
  ['review-browser', 'Capture a local preview at 390, 1440 and 1728px in light and dark mode. Save screenshots, geometry findings, accessibility results and a spacing-input.json file.', 'http://127.0.0.1:5173'],
  ['preview-install', 'See which files and dependencies a kit would add and which existing files may need merging.', 'vercel project-inventory.json button input'],
  ['diff-tokens', 'Compare two CSS files or Eidova JSON token exports, including values and aliases in each mode.', 'before.css after.css'],
] as const;
const references = [
  ['AGENT-SETUP.md', 'Agent instructions', 'AGENTS.md starter, llms.txt index and client configurations.'],
  ['CLIENTS.md', 'Client setup', 'Configuration formats for Codex, Claude, Cursor and VS Code.'],
  ['API.md', 'API reference', 'Tool parameters, transports and runtime behavior.'],
  ['DESIGN-FAMILIES.md', 'Design families', `${Object.keys(catalogThemes).length} themes, their uses and tradeoffs.`],
  ['BUNDLED-RESOURCES.md', 'Resource library', 'Original files, previews, downloads and licenses.'],
  ['CONTENT-LIBRARY.md', 'Guidance library', 'Read, edit and import principles and review rules.'],
  ['DTCG.md', 'Design tokens', 'Export tokens in a portable format.'],
  ['DEPLOYMENT.md', 'Run and deploy', 'Self-hosting, storage and configuration.'],
  ['RUNTIME-BOUNDARIES.md', 'Capabilities and limits', 'What runs locally, what is hosted and what is unavailable.'],
  ['REVIEW-QUALITY.md', 'Review quality gate', 'Fixture results, tool coverage, incomplete evidence and known limits.'],
] as const;
const categories = [...new Set(toolData.tools.map(tool => tool.category))].sort();
const searchIndex = toolData.tools.map(tool => ({ tool, text: `${tool.name} ${tool.description} ${tool.category} ${tool.parameters.map(parameter => parameter.name).join(' ')}`.toLowerCase() }));

export function Docs() {
  const { theme, toggleTheme, pageTheme } = useAppearance();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [toolsOpen, setToolsOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const selectedTheme = pageTheme ? catalogThemes[pageTheme] : null;
  const starterPrompt = `Use Eidova’s get-website-blueprint to plan an original website for [product and audience]. Study [optional public reference URLs] with research-web-reference and your browser. ${selectedTheme ? `Use the ${selectedTheme.title} theme (${selectedTheme.id}).` : 'Keep any existing brand, or choose a suitable theme.'} Build the composition, typography, imagery and motion in my project, then render and review desktop and mobile.`;
  const tools = useMemo(() => {
    const terms = query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
    return searchIndex.filter(({ tool, text }) => (category === 'all' || tool.category === category) && terms.every(term => text.includes(term))).map(({ tool }) => tool);
  }, [category, query]);

  function clearTools() {
    setQuery('');
    setCategory('all');
    search.current?.focus();
  }

  return <>
    <a className="skip-link" href="#main">Skip to documentation</a>
    <SiteHeader theme={theme} onToggleTheme={toggleTheme} />
    <main id="main" className="docs-main" tabIndex={-1}>
      <header className="docs-heading">
        <p className="docs-eyebrow">Get started</p>
        <h1>Documentation</h1>
        <p>Give your coding agent a website blueprint, then build and review it in your project.</p>
      </header>
      <div className="docs-layout">
        <nav className="docs-navigation" aria-label="Documentation sections">
          <a href="#quick-start">Connect</a><a href="#workflow">Plan the website</a><a href="#first-request">Build and review</a><a href="#capabilities">What you can build</a><a href="#tool-directory">Tools and API</a><a href="#review-evidence">Review checks</a><a href="#local-commands">Local commands</a><a href="#reference">Reference</a>
        </nav>
        <div className="docs-content">
          <section id="quick-start" className="docs-section docs-start" aria-labelledby="quick-start-title">
            <div><h2 id="quick-start-title">1. Connect Eidova</h2><p>Choose your coding client and copy its setup. Start a new chat and ask your agent to use Eidova. One connection includes all the public tools.</p><p><a href={source + 'CLIENTS.md'}>Client setup and troubleshooting</a></p></div>
            <QuickStart />
          </section>
          <section id="workflow" className="docs-section" aria-labelledby="workflow-title">
            <h2 id="workflow-title">2. Plan the website</h2>
            <p>Describe your product, audience and main action. Add one to three public website references if you have them. Eidova’s <code>get-website-blueprint</code> provides a plan for composition, typography, imagery and motion, with source examples your agent can build from.</p>
            <p>Your agent studies the references in its browser and supplies observations. <code>research-web-reference</code> adds evidence from public page source and design tokens. The blueprint helps adapt those ideas into an original website for your product.</p>
            <a href={appearanceHref('/playground')}>Try themes in the playground</a>
          </section>
          <section id="first-request" className="docs-section" aria-labelledby="first-request-title">
            <h2 id="first-request-title">3. Build and review</h2>
            <p>Your coding agent writes the site in your project, renders it in a browser and refines the result. Ask it to check desktop and mobile layouts, keyboard access and reduced motion alongside the visual direction.</p>
            <div className="docs-command"><h3>Try this, then change the goal</h3><pre tabIndex={0} aria-label="Starter prompt"><code>{starterPrompt}</code></pre><CopyButton value={starterPrompt}>Copy starter prompt</CopyButton></div>
            <p>{selectedTheme ? `This prompt includes your selected theme: ${selectedTheme.title}.` : 'No theme selected. This prompt lets your agent choose.'} You do not need to choose individual tools.</p>
          </section>
          <section id="capabilities" className="docs-section" aria-labelledby="capabilities-title">
            <h2 id="capabilities-title">A complete visual direction</h2>
            <p>Ask for the result you want. Your agent can find the relevant guidance and source examples through the same connection.</p>
            <ul className="docs-supported">
              <li><h3>Website blueprints</h3><p>Page composition, section sequence, typography, imagery and motion decisions tailored to your product and references.</p></li>
              <li><h3>Reference research</h3><p>Public source and token evidence combined with your agent’s browser observations of layout, motion and interactions.</p></li>
              <li><h3>Interfaces</h3><p>Responsive pages, dashboards, forms, component systems, and interactive widgets.</p></li>
              <li><h3>Animation and scrolling</h3><p>Transitions, hover effects, scroll reveals, parallax, and animated layouts using the relevant source examples and motion guidance.</p></li>
              <li><h3>3D and graphics</h3><p>Three.js and React Three Fiber guidance, shaders, scene performance, and WebGPU / TSL references.</p></li>
            </ul>
            <p>For example: “Build a product page with an interactive 3D scene, scroll reveals, and a lightweight mobile version.” Your agent builds and tests it in your project; extra assets and rendering tools depend on the request.</p>
            <a href={appearanceHref('/resources')}>Explore the source library</a>
          </section>
          <section id="tool-directory" className="docs-section docs-tools" aria-labelledby="tool-directory-title">
            <div className="docs-section-heading"><div><h2 id="tool-directory-title">Tools and API (optional)</h2><p>Your agent handles these. Open the reference when you need a specific tool or parameter.</p></div><a href={source + 'API.md'}>Full API reference</a></div>
            <details className="docs-advanced" onToggle={event => setToolsOpen(event.currentTarget.open)}><summary>Browse all {toolData.publicTools} tools</summary>
            {toolsOpen && <>
            <div className="docs-tool-filters">
              <label className="docs-field" htmlFor="docs-tool-search">Search tools<Input ref={search} id="docs-tool-search" type="search" placeholder="Try forms, contrast or tokens" value={query} onChange={event => setQuery(event.target.value)} /></label>
              <label className="docs-field" htmlFor="docs-tool-category">Tool category<select id="docs-tool-category" value={category} onChange={event => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map(name => <option key={name}>{name}</option>)}</select></label>
            </div>
            <p className="docs-result-count" role="status">{tools.length} of {toolData.publicTools} tools</p>
            {tools.length ? <ul className="docs-tool-list">{tools.map(tool => <li key={tool.name} id={'tool-' + tool.name}>
              <div className="docs-tool-heading"><h3><code>{tool.name}</code></h3><span>{tool.category}</span></div><p>{tool.description}</p>
              {tool.parameters.length ? <details><summary aria-label={'Parameters for ' + tool.name}>Parameters ({tool.parameters.length})</summary><dl className="docs-parameters">{tool.parameters.map(parameter => <div key={parameter.name}><dt><code>{parameter.name}</code></dt><dd><span>{parameter.type} · {parameter.required ? 'Required' : 'Optional'}</span>{parameter.choices.length > 0 && <span>Choices: {parameter.choices.map(choice => typeof choice === 'string' ? choice : JSON.stringify(choice)).join(', ')}</span>}</dd></div>)}</dl></details> : <p className="docs-no-parameters">No parameters.</p>}
            </li>)}</ul> : <div className="docs-empty"><h3>No matching tools.</h3><p>Try another task or clear the filters.</p><Button variant="outline" onClick={clearTools}>Clear tool filters</Button></div>}
            </>}
            </details>
          </section>
          <section id="review-evidence" className="docs-section" aria-labelledby="review-evidence-title">
            <h2 id="review-evidence-title">Review checks (optional)</h2>
            <details className="docs-advanced"><summary>How your agent should check its work</summary>
            <div className="docs-evidence">
              <div><h3>Source findings</h3><p><code>review-ui-code</code> checks supplied source for missing names and labels, click targets without keyboard support, and explicit low-contrast color pairs. Findings include a location and fix.</p><p>A clean result means no deterministic issues were found in the supplied source. Dynamic labels, inherited colors and actual behavior remain unverified.</p></div>
              <div><h3>Measured geometry</h3><p><code>inspect-spacing</code> measures captured DOM geometry. Capture 390, 1440 and 1728px and declare the states needed for the task. Missing widths, states or empty captures produce a partial report.</p><p>The geometry score counts finding penalties. It is withheld for incomplete evidence and never rates overall visual quality.</p></div>
              <div><h3>Human review</h3><p>Inspect screenshots for hierarchy and appearance. Use a keyboard and complete the task, including failure and recovery. Check dynamic labels, computed contrast and interactive states.</p><p>Keep source findings, geometry measurements and human checks separate in your handoff.</p></div>
            </div>
            <p><a href={source + 'REVIEW-QUALITY.md'}>Read the fixture results and review limits</a></p>
            <details><summary>Kit handoff and icon tools</summary><p>HTML kits lead with required setup. CSS, examples and policies remain in machine-readable fields; use <code>detail: "full"</code> for complete guidance.</p><p><code>find-icons</code> and <code>get-icon-files</code> are included at <code>/mcp</code>. Use them to keep a consistent icon library. Call only tools returned by your connection.</p></details>
            </details>
          </section>
          <section id="local-commands" className="docs-section" aria-labelledby="local-commands-title">
            <h2 id="local-commands-title">Local commands (optional)</h2><details className="docs-advanced"><summary>Commands for local development and CI</summary><p>Build the Eidova MCP checkout and run these examples from its root. Each command gives your agent or CI a JSON result.</p><p><a href={source + 'AGENT-SETUP.md#local-review-commands'}>Browser setup and input examples</a></p>
            <div className="docs-local-examples">{localCommands.map(([name, description, args]) => {
              const command = `node dist/stdio.js ${name} ${args}`;
              return <div className="docs-command" key={name}><h3>{name}</h3><p>{description}</p><pre tabIndex={0} aria-label={name + ' example'}><code>{command}</code></pre><CopyButton value={command}>{`Copy ${name} command`}</CopyButton></div>;
            })}</div>
            <details className="docs-capture-example"><summary>Capture the states your task needs</summary>
              <p>The local command captures the default page and keyboard focus. For task-specific states, save a plan such as <code>review-states.json</code>. Each state starts from a fresh page.</p>
              <div className="docs-command"><h3>Example: default, menu open and keyboard focus</h3><pre tabIndex={0} aria-label="Review state plan example"><code>{JSON.stringify([{ name: 'default', steps: [] }, { name: 'menu-open', steps: [{ action: 'click', selector: '#menu-trigger' }] }, { name: 'keyboard-focus', steps: [{ action: 'focus', selector: '#email' }] }], null, 2)}</code></pre><pre tabIndex={0} aria-label="Review state capture command"><code>node dist/stdio.js review-browser http://127.0.0.1:5173 --states review-states.json</code></pre></div>
              <p>Replace the selectors with controls on your page. Actions support click, hover, focus and key presses. Read the report’s coverage and remaining human checks, then submit the generated <code>spacing-input.json</code> as the arguments to <code>inspect-spacing</code>.</p>
              <p>Use a local page with test data. The hosted MCP cannot open a browser. With another browser tool, request <code>inspect-spacing</code> without states, evaluate its capture script at the recommended widths, and submit the snapshots.</p>
            </details></details>
          </section>
          <section id="reference" className="docs-section docs-reference" aria-labelledby="reference-title">
            <h2 id="reference-title">Reference</h2><p>Detailed project documents open in the source repository.</p><ul>{references.map(([file, title, description]) => <li key={file}><h3><a href={source + file}>{title}</a></h3><p>{description}</p></li>)}</ul><a href={source.replace('/blob/main/docs/', '/tree/main/docs')}>Browse every project document</a>
          </section>
        </div>
      </div>
    </main><SiteFooter />
  </>;
}
