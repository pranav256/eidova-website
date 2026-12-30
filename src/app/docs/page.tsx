import brand from '../../brand.json';
import { PageFrame } from '../../migration/PageFrame';
import { Setup } from '../../migration/Setup.client';
import { CopyText } from '../../migration/CopyText.client';
import { ThemeNavigationFields, ThemeNavigationLink } from '../../site-theme/ThemeNavigation';
import { Button, Input } from '../../migration/FormControls.client';
import { NativeFilterForm } from '../../migration/NativeFilterForm.client';
import { contentMetadata, firstParam, mcpEndpoint, mcpRepository, type SearchParams } from '../../migration/metadata';
import { defaultThemeId } from '../../lib/theme-selection';
import { getTheme } from '../../lib/theme-catalog';
import toolData from '../../showcase-data.json';
import '../../docs.css';

export const metadata = contentMetadata('The manual', `Connect your coding agent to ${brand.name}, plan a website, retrieve complete source and verify the rendered result. Tools, setup, local commands and API references.`, '/docs');

const source = mcpRepository + '/blob/main/docs/';
const sections = [
  ['the-system', 'Explore the system'],
  ['quick-start', 'Connect'],
  ['workflow', 'Plan the website'],
  ['first-request', 'Build and review'],
  ['capabilities', 'Capabilities'],
  ['tool-directory', 'Tools and API'],
  ['review-evidence', 'Review checks'],
  ['local-commands', 'Local commands'],
  ['reference', 'Reference'],
] as const;

const localCommands = [
  ['review-browser', 'Capture a local preview at 390, 1440 and 1728px in light and dark mode. Save screenshots, geometry findings, accessibility results and spacing-input.json.', 'http://127.0.0.1:5173'],
  ['preview-install', 'See which files and dependencies a kit would add and which existing files may need merging.', 'vercel project-inventory.json button input'],
  ['diff-tokens', `Compare two CSS files or ${brand.name} JSON token exports, including values and aliases in each mode.`, 'before.css after.css'],
] as const;
const references = [
  ['AGENT-SETUP.md', 'Agent instructions', 'AGENTS.md starter, llms.txt index and client configurations.'],
  ['CLIENTS.md', 'Client setup', 'Configuration formats for OpenCode, Codex, Claude, Cursor and VS Code.'],
  ['API.md', 'API reference', 'Tool parameters, transports and runtime behavior.'],
  ['DESIGN-FAMILIES.md', 'Design families', 'Theme uses, materials and tradeoffs.'],
  ['BUNDLED-RESOURCES.md', 'Resource library', 'Original files, previews, downloads and licenses.'],
  ['CONTENT-LIBRARY.md', 'Guidance library', 'Read, edit and import principles and review rules.'],
  ['DTCG.md', 'Design tokens', 'Export tokens in a portable format.'],
  ['DEPLOYMENT.md', 'Run and deploy', 'Self-hosting, storage and configuration.'],
  ['RUNTIME-BOUNDARIES.md', 'Capabilities and limits', 'What runs locally, what is hosted and what is unavailable.'],
  ['REVIEW-QUALITY.md', 'Review quality gate', 'Fixture results, coverage, incomplete evidence and known limits.'],
] as const;

export default async function DocsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const query = firstParam(params['tool-q']).slice(0, 200);
  const categories = [...new Set(toolData.tools.map(tool => tool.category))].sort();
  const category = firstParam(params['tool-category']) || 'all';
  const terms = query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const tools = toolData.tools.filter(tool => {
    const text = `${tool.name} ${tool.description} ${tool.category} ${tool.parameters.map(parameter => parameter.name).join(' ')}`.toLowerCase();
    return (category === 'all' || category === tool.category) && terms.every(term => text.includes(term));
  });
  const requestedTheme = firstParam(params.theme);
  const selectedTheme = requestedTheme !== defaultThemeId ? getTheme(requestedTheme)?.id : undefined;
  const starterPrompt = `Use ${brand.name}’s get-website-blueprint to plan an original website for [product and audience]. Study [optional public reference URLs] with research-web-reference and your browser. ${selectedTheme ? `Use theme ${selectedTheme}.` : 'Keep any existing brand, or choose a suitable theme.'} Retrieve the complete source, then build the composition, typography, imagery and motion in my project. Render desktop and mobile, review the result, repair findings and verify the working interactions. Send the current sourceRevision and evidence to get-design-workflow. Include a nonblank artifact label for each passing check.`;
  return <PageFrame page="docs" searchParams={params}
    hero={<header className="docs-heading">
      <div><p className="docs-eyebrow">{brand.name} / Documentation</p><h1>The manual.</h1></div>
      <div className="docs-heading-notes">
        <p>Connect your coding agent to {brand.name} and take a website from its first brief to a browser review.</p>
        <a href="#tool-directory">Browse {toolData.publicTools} tools</a>
      </div>
    </header>}
    primary={<div className="docs-layout">
      <nav className="docs-navigation" aria-label="Documentation sections">
        <p className="docs-eyebrow">Contents</p>
        {sections.map(([id, label], index) => (
          <a key={id} href={'#' + id}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{label}</a>
        ))}
      </nav>
      <div className="docs-content">
        <section id="the-system" className="docs-section" aria-labelledby="the-system-title"><h2 id="the-system-title">Meet the system.</h2><p>Start with the foundations behind {brand.name}, try the working component states, or explore a complete website direction. The component examples include source you can inspect and copy.</p><div className="migration-actions"><ThemeNavigationLink searchParams={params} className="migration-link" href="/foundations">Foundations ↗</ThemeNavigationLink><ThemeNavigationLink searchParams={params} className="migration-link" href="/components">Components ↗</ThemeNavigationLink><ThemeNavigationLink searchParams={params} className="migration-link" href="/themes">Website directions ↗</ThemeNavigationLink></div></section>
        <section id="quick-start" className="docs-section docs-start" aria-labelledby="quick-start-title">
          <div>
            <h2 id="quick-start-title">1. Connect {brand.name}</h2>
            <p>Choose your client and follow its setup instructions. In a new chat, ask your agent to list the {brand.name} tools.</p>
          </div>
          <Setup endpoint={mcpEndpoint} />
          <a href={source + 'CLIENTS.md'}>Client setup and troubleshooting</a>
        </section>
        <section id="workflow" className="docs-section" aria-labelledby="workflow-title">
          <h2 id="workflow-title">2. Plan the website</h2>
          <p>Describe your product, who it’s for and what visitors should do first. Add one to three public reference sites if you have them.</p>
          <p>Your agent studies those sites in a browser. <code>research-web-reference</code> adds details from public page source and design tokens. With <code>get-website-blueprint</code>, your agent can plan an original layout, choose typography, imagery and motion, and find source examples.</p>
          <p>Use <code>get-design-workflow</code> to track the current revision and review findings. Each passing check needs an <code>artifact</code> label, such as a screenshot filename. Labels are optional for failed or unavailable checks. Your agent inspects the evidence. {brand.name} does not open the files.</p>
          <div className="docs-workflow-links">
            <ThemeNavigationLink searchParams={params} href="/themes">Browse complete website themes</ThemeNavigationLink>
            <ThemeNavigationLink searchParams={params} href="/playground">Try a theme in context</ThemeNavigationLink>
          </div>
        </section>
        <section id="first-request" className="docs-section" aria-labelledby="first-request-title">
          <h2 id="first-request-title">3. Build and review</h2>
          <p>Replace the brackets with your brief. Ask your agent to build the site in your project and check the result in a browser, including desktop and mobile layouts, keyboard access and reduced motion.</p>
          <div className="docs-command">
            <h3>Starter prompt</h3>
            <pre tabIndex={0} aria-label="Starter prompt"><code>{starterPrompt}</code></pre>
            <CopyText value={starterPrompt}>Copy starter prompt</CopyText>
          </div>
          <p>{selectedTheme ? `This prompt includes your selected theme: ${selectedTheme}.` : 'Your agent can choose a theme.'} You don’t need to choose individual tools.</p>
        </section>
        <section id="capabilities" className="docs-section" aria-labelledby="capabilities-title">
          <h2 id="capabilities-title">A complete visual direction</h2>
          <p>Ask for the result you want. Your agent can find guidance and source examples through the same connection.</p>
          <ul className="docs-supported">
            <li><h3>Website blueprints</h3><p>Page layout, section order, typography, imagery and motion for your product.</p></li>
            <li><h3>Reference research</h3><p>Public source and design tokens alongside your agent’s browser observations of layout, motion and interactions.</p></li>
            <li><h3>Interfaces</h3><p>Responsive pages, dashboards, forms, component systems and interactive widgets.</p></li>
            <li><h3>Animation and scrolling</h3><p>Source examples for transitions, hover effects, scroll reveals, parallax and animated layouts.</p></li>
            <li><h3>3D and graphics</h3><p>Three.js and React Three Fiber guidance, shaders, scene performance and WebGPU / TSL references.</p></li>
          </ul>
          <p>For example: “Build a product page with an interactive 3D scene, scroll reveals and a lightweight mobile version.” Your agent builds and tests it in your project. Extra assets and rendering tools depend on the request.</p>
          <ThemeNavigationLink searchParams={params} href="/resources">Explore the source library</ThemeNavigationLink>
        </section>
        <section id="tool-directory" className="docs-section docs-tools" aria-labelledby="tool-directory-title"><div className="docs-section-heading"><div><h2 id="tool-directory-title">Tools and API (optional)</h2><p>These tools are public. Local stdio and workspace owners also have <code>set-team-rules</code> for editing rules.</p></div><a href={source + 'API.md'}>Full API reference</a></div><details className="docs-advanced" open={Boolean(query || category !== 'all')}><summary>Browse all {toolData.publicTools} tools</summary>
          <NativeFilterForm className="migration-filters" action="/docs#tool-directory"><ThemeNavigationFields searchParams={params} /><label htmlFor="docs-tool-search">Search tools<Input id="docs-tool-search" name="tool-q" type="search" placeholder="Try forms, contrast or tokens" defaultValue={query} maxLength={200} /></label><label htmlFor="docs-tool-category">Tool category<select id="docs-tool-category" name="tool-category" defaultValue={category}><option value="all">All categories</option>{categories.map(name => <option key={name}>{name}</option>)}</select></label><Button type="submit">Search tools</Button></NativeFilterForm>
          <p className="docs-result-count" role="status">{tools.length} of {toolData.publicTools} tools</p>
          {tools.length ? <ul className="docs-tool-list">{tools.map(tool => <li key={tool.name} id={'tool-' + tool.name}><div className="docs-tool-heading"><h3><code>{tool.name}</code></h3><span>{tool.category}</span></div><p>{tool.description}</p>{tool.parameters.length ? <details><summary aria-label={'Parameters for ' + tool.name}>Parameters ({tool.parameters.length})</summary><dl className="docs-parameters">{tool.parameters.map(parameter => <div key={parameter.name}><dt><code>{parameter.name}</code></dt><dd><span>{parameter.type} · {parameter.required ? 'Required' : 'Optional'}</span>{parameter.choices.length > 0 && <span>Choices: {parameter.choices.map(choice => typeof choice === 'string' ? choice : JSON.stringify(choice)).join(', ')}</span>}</dd></div>)}</dl></details> : <p>No parameters.</p>}</li>)}</ul> : <div className="docs-empty"><h3>No matching tools.</h3><p>Try another task or clear the filters.</p><ThemeNavigationLink searchParams={params} className="migration-link" href="/docs#tool-directory">Clear tool filters</ThemeNavigationLink></div>}
        </details></section>
        <section id="review-evidence" className="docs-section" aria-labelledby="review-evidence-title"><h2 id="review-evidence-title">Review checks (optional)</h2><details className="docs-advanced"><summary>How your agent should check its work</summary><div className="docs-evidence"><div><h3>Source findings</h3><p><code>review-ui-code</code> checks supplied source for missing names and labels, click targets without keyboard support and explicit low-contrast color pairs. Findings include a location and fix.</p><p>A clean result means no deterministic issues were found in the supplied source. Dynamic labels, inherited colors and actual behavior remain unverified.</p></div><div><h3>Measured geometry</h3><p><code>inspect-spacing</code> measures captured DOM geometry. Capture 390, 1440 and 1728px and declare the states needed for the task. Missing widths, states or empty captures produce a partial report.</p><p>The geometry score counts finding penalties. It is withheld for incomplete evidence and never rates overall visual quality.</p></div><div><h3>Rendered review</h3><p>Inspect screenshots for hierarchy and appearance. Use a keyboard and complete the task, including failure and recovery. Check dynamic labels, computed contrast and interactive states.</p><p>Keep source findings, geometry measurements and human checks separate in your handoff.</p></div></div><p><a href={source + 'REVIEW-QUALITY.md'}>Read the fixture results and review limits</a></p><details><summary>Kit handoff and icon tools</summary><p>HTML kits lead with required setup. CSS, examples and policies remain in machine-readable fields; use <code>detail: "full"</code> for complete guidance.</p><p><code>find-icons</code> and <code>get-icon-files</code> are included at <code>/mcp</code>. Use them to keep a consistent icon library. Call only tools returned by your connection.</p></details></details></section>
        <section id="local-commands" className="docs-section" aria-labelledby="local-commands-title"><h2 id="local-commands-title">Local commands (optional)</h2><details className="docs-advanced"><summary>Commands for local development and CI</summary><p>Build the {brand.name} MCP checkout and run these examples from its root. Each command gives your agent or CI a JSON result.</p><p><a href={source + 'AGENT-SETUP.md#local-review-commands'}>Browser setup and input examples</a></p><div className="docs-local-examples">{localCommands.map(([name, description, args]) => { const command = `node dist/stdio.js ${name} ${args}`; return <div className="docs-command" key={name}><h3>{name}</h3><p>{description}</p><pre tabIndex={0} aria-label={name + ' example'}><code>{command}</code></pre><CopyText value={command}>{`Copy ${name} command`}</CopyText></div>; })}</div><details className="docs-capture-example"><summary>Capture the states your task needs</summary><p>The local command captures the default page and keyboard focus. For task-specific states, save a plan such as <code>review-states.json</code>. Each state starts from a fresh page.</p><div className="docs-command"><h3>Example: default, menu open and keyboard focus</h3><pre tabIndex={0} aria-label="Review state plan example"><code>{JSON.stringify([{ name: 'default', steps: [] }, { name: 'menu-open', steps: [{ action: 'click', selector: '#menu-trigger' }] }, { name: 'keyboard-focus', steps: [{ action: 'focus', selector: '#email' }] }], null, 2)}</code></pre><pre tabIndex={0} aria-label="Review state capture command"><code>node dist/stdio.js review-browser http://127.0.0.1:5173 --states review-states.json</code></pre></div><p>Replace the selectors with controls on your page. Actions support click, hover, focus and key presses. Read the report’s coverage and remaining human checks, then submit the generated <code>spacing-input.json</code> as the arguments to <code>inspect-spacing</code>.</p><p>Use a local page with test data. The hosted MCP cannot open a browser. With another browser tool, request <code>inspect-spacing</code> without states, evaluate its capture script at the recommended widths and submit the snapshots.</p></details></details></section>
        <section id="reference" className="docs-section docs-reference" aria-labelledby="reference-title"><h2 id="reference-title">Reference</h2><p>Detailed project documents open in the source repository.</p><ul>{references.map(([file, title, description]) => <li key={file}><h3><a href={source + file}>{title}</a></h3><p>{description}</p></li>)}</ul><a href={mcpRepository + '/tree/main/docs'}>Browse every project document</a></section>
      </div>
    </div>}
  />;
}
