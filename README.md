# Eidova website

Eidova gives coding agents website blueprints, reference research, design resources and review tools. The agent implements and renders the website in the user's project. The homepage explains the workflow and connects a client; /playground provides interactive components and themes, /docs contains setup and tool reference, and /resources contains the original design library.

The website uses one complete MCP connection at https://eidova-mcp.vercel.app/mcp. Public setup assets are [AGENTS.md](public/AGENTS.md), [llms.txt](public/llms.txt) and client examples in [mcp-config](public/mcp-config). Merge project instructions and configs into existing files. The sibling [MCP deployment guide](../eidova-mcp/docs/DEPLOYMENT.md) describes environment overrides and rollout order.

## Playground

All eight interactive modules are present from the start. Try themes and desktop/mobile widths; your coding agent handles project implementation through Eidova MCP. Theme controls apply the **62 approved themes** across the playground, Docs and Resources. The default uses Mistral AI's warm surfaces and orange actions. Each theme owns its typography, and only the active theme's required font files load. [DESIGN.md](DESIGN.md) records the product's design conventions.

Appearance follows the system unless a saved or shared choice overrides it. The URL uses ?page-theme=<id> and ?mode=light|dark; saved choices use eidova-page-theme and eidova-theme. An explicit ?page-theme=eidova-default restores the base appearance. The source package with ID default is a separate selectable palette. Navigation carries appearance choices even when storage is unavailable. Retired theme IDs are no longer redirected.

Original component specimens retain their own fonts, tokens and isolated styles. Open /?specimen=editorial-dark for the native specimen. Resource preview dialogs preserve focus, nested Escape handling, source downloads and manual clipboard recovery. Shared and saved appearance choices do not alter source packages.

## Original resources

The resource library retains **948 source packages** in **883 compact browse rows**: 152 design systems, 280 design templates, 343 plugin designs, 168 skills, three framework/live-artifact templates and two source catalogs. This includes 165 standalone Recent website themes: 160 reconstructions and five independently authored alternatives. Agents can search and retrieve their HTML/CSS/JS through `find-website-theme` and `get-website-theme`. Package licenses do not establish redistribution rights for third-party fonts, images or trademarks; verify or replace those assets before publishing. Exact preview and companion-file duplicates share a row; source instructions and licenses remain available under Details. Systems may use their approved canonical page palette without removing their original source.

/resources starts with 16 entries. Search and type filters reset the limit; Show more adds 16, and Show all is explicit. Readers support literal source, companion files, sandboxed HTML and media previews, byte-exact downloads, retry and keyboard focus return. ?resource=<id> opens a source reader directly. All source downloads are also available without JavaScript.

The generated resource index is src/resource-catalog.json. Regenerate it through the MCP repository's resources:import command. Requests use /api/resources/:kind/:id, attachment routes, /api/resources/license and /api/resource-previews through the same-origin proxy. Keep resource IDs, source/license bytes and preview isolation intact. See the [bundled library guide](../eidova-mcp/docs/BUNDLED-RESOURCES.md).

## Develop and verify

Use Node **24** and the committed lockfile:

```sh
npm ci
npm run dev
npm run check
npm run build
npm run preview -- --port 5512
```

After building, run npm run test:metadata and npm run test:agent-setup. With the built site and matching local API running, use npm run test:redesign, npm run test:resources and npm run test:page-themes. [docs/REVIEW.md](docs/REVIEW.md) explains their scope and release boundary.

Browser scripts accept REVIEW_URL (default http://127.0.0.1:5512) and BROWSER_EXECUTABLE, a native browser path. Their defaults are Microsoft Edge on Windows and Playwright Chromium elsewhere. WEBSITE_EXPECTED_MCP_URL must match VITE_MCP_URL. MCP_ROOT selects the sibling MCP checkout; it accepts an absolute path, a relative path from the working directory or a file: directory URL. Run npm run test:verification for configuration regressions.

To use a local API, copy .env.example to a local environment file and set MCP_PROXY_ORIGIN=http://localhost:3000, VITE_MCP_URL=http://localhost:3000/mcp. These are public build settings. Never put credentials in VITE_* variables or public files.

## Maintain and deploy

The API and website are independent repositories. From the sibling MCP checkout, run:

```sh
npm run sync:previews
node scripts/sync-website-themes.mjs ../eidova-website
```

Specimens come from original registry files; src/previews/manifest.json records hashes. A Vite adapter loads the licensed local Doto font for Industrial while retaining the source copy. Theme consolidation preserves original packages and licenses. npm run themes:consolidate previews automatic palette consolidation; -- --apply removes qualifying identical-token/same-component duplicates from the approved selection and refreshes palettes and live families. Similarity alone is a review signal.

Use Vercel's Vite preset, npm run build and output dist. Coordinate the API endpoint, registry/resource rewrites and EIDOVA_WEBSITE_URL. Deploy the matching MCP before the website. A Git push can trigger deployment; verify CI, live health, complete tool discovery and source downloads before declaring the site released.

## License

MIT. [NOTICE.md](NOTICE.md) lists component, icon and font notices. Served notices live under public/licenses. Original resource licenses and external build or generation requirements remain with their source files.

## Author

Built by **Pranav PK** (`@pranav256`) — [Portfolio](https://pranav256.vercel.app) · [GitHub](https://github.com/pranav256)

\n
