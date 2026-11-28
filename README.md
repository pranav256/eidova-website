# Eidova website

This source configures `https://eidova-mcp.vercel.app/mcp` with all 41 public tools. Clients connect directly to the branded API alias. Website API/registry requests and optional `/mcp` forwarding use the same alias. See the MCP [deployment guide](../eidova-mcp/docs/DEPLOYMENT.md) for environment overrides and rollout order.

Public setup assets are [AGENTS.md](public/AGENTS.md), [llms.txt](public/llms.txt) and client examples in `public/mcp-config`. Merge project instructions/configs rather than replacing existing files. Run `npm run build` then `npm run test:agent-setup` to verify the built assets and canonical metadata.

The public design toolkit and connection guide targets https://eidova.vercel.app/. Its warm paper/rust design, locally loaded Newsreader headings, Inter controls and JetBrains Mono code are defined in [DESIGN.md](DESIGN.md). The sticky navbar theme slider compares the catalog's retained themes plus the default immediately and preserves saved/shared choices.

The homepage introduces the toolkit; `/showcase` connects five capability summaries to real demonstrations. [Review evidence](docs/REVIEW.md) records completed checks. The matching **0.2.0** API exposes one complete **41-tool** public connection.

The Eidova resource library includes all 784 advertised resources:
152 systems, 115 design templates, 343 plugin designs, 169
skills, three framework/live-artifact templates and two source catalogs. The
resource browser filters systems, templates, plugin designs, skills and source catalogs; it previews
original HTML/media, reads companion files and downloads exact source bytes. HTML
previews use an opaque sandbox. Source licenses and external build or generation
requirements are preserved. See the MCP [library guide](../eidova-mcp/docs/BUNDLED-RESOURCES.md).

`/resources` starts with 16 entries, with search, type filters, previews, source reading and downloads. Show more adds 16 entries; showing the entire collection is an explicit choice. It is linked from the navbar and homepage library. All resources also have download links without JavaScript. Local keep/skip review is optional and can happen later.

The matching API and website have separate Eidova repositories and coordinated deployment settings. The [review guide](docs/REVIEW.md) records maintained checks and their limits. Appearance preferences use `eidova-theme` and persist across sessions.

`/showcase` brings the design tools into one interactive page: three approved native component specimens, exact palette exports, licensed Lucide icons, validation and motion examples, a live copy review, platform guidance, all 784 resources and the public tool directory. The homepage, header and footer link to it. The examples keep the site's existing theme; component specimens retain their own appearance. Copy review uses the same-origin `/api/showcase/mcp` proxy and preserves drafts when a request fails. Demo invitations are never sent. See the [review guide](docs/REVIEW.md) for local production-build checks and deployment limits.

The Editorial, Industrial and Glass families show actual Button, Input, Card, Dialog, Table and Sidebar source in isolated workspace-settings specimens. Compact palette rows show the 110 approved themes beside one live preview. Selecting a name updates the preview; the Motion view demonstrates interruptible interactions with a reduced-motion fallback. **Preview & HTML** opens the same working HTML form for every theme, with readable source and a standalone download. **Original components** or **Original design** opens the source preview when available; `/?specimen=editorial-dark` opens the full specimen separately. CSS is isolated from the website shell, fonts load by family, and sample data resets when reopened. Excluded website specimens are not bundled; their original registry source remains in the MCP repository.

Choose **Use theme** in the viewer to reveal **Best for** and **Consider** guidance from the same family catalog used by the MCP. **Copy agent prompt** preserves the selected theme ID and existing project decisions. Expand **Project instructions** to read the prompt or download **DESIGN.md**, which records exact tokens, source CSS hash, component inventory and review steps. A variant downloads its own document while clearly labeling the representative preview. The same-origin download route is proxied in Vite and Vercel; deploy the matching MCP before the site.

The installation section follows the hero: choose Codex, Claude Code, Claude Desktop, Cursor, VS Code or a server URL, then copy the command/configuration. The `/mcp` endpoint includes all 41 public tools; there is no package or profile selector. First-task examples follow the workflow. Original registry specimens and bundled HTML designs remain available from the viewer.

The website uses warm paper surfaces, rust accents, Newsreader headings, Inter controls and JetBrains Mono code. It follows system appearance while preserving saved and URL choices, with a light/dark toggle in the header. The navbar slider applies a page palette immediately; **Preview & HTML** opens an isolated viewer while preserving setup, scroll and focus. All retained theme IDs are searchable, including BMW, BMW M, Bugatti and Brutalism; the list starts with 12 distinct palettes and Show more adds 12. Search and appearance filters reset that limit. Variant samples use their exact tokens; their optional original component view identifies the representative family.

Run `npm run themes:consolidate` to preview automatic palette consolidation, or `npm run themes:consolidate -- --apply` to apply qualifying removals and regenerate the catalog. Automatic removals require identical effective tokens in both appearances and the same component implementation; native registry themes and the last theme in a source category are protected. High similarity alone is a review signal. Original source packages and licenses remain available, and retired theme links resolve directly to a retained choice.

Preview, mode, search and filters persist through URL/browser state. `?preview=<id>` opens the viewer. The site-wide palette uses `?page-theme=<id>` and saved `eidova-page-theme`; explicit `?page-theme=eidova-default` restores Eidova's base appearance. The Library system with ID `default` remains selectable as its own palette. Escape works inside the preview and returns focus on close; nested dialogs close first. Copy failure has a manual recovery path. No client configuration is changed automatically.

[Review evidence](docs/REVIEW.md) records local checks and their scope. The MCP repository's [family recipes](https://github.com/pranav256/eidova-mcp/blob/main/docs/DESIGN-FAMILIES.md) and [client matrix](https://github.com/pranav256/eidova-mcp/blob/main/docs/CLIENTS.md) explain installation and verification boundaries.

## Develop and build

Requires Node **22.12+**:

```sh
npm ci
npm run dev
npm run check
npm run build
npm run preview -- --port 5512
```

With the preview running, run `npm run test:redesign` in another terminal. Set `REVIEW_URL` to its origin and `WEBSITE_EXPECTED_MCP_URL` to the same endpoint used for `VITE_MCP_URL`; for the local API these are `http://127.0.0.1:5512` and `http://localhost:3000/mcp`.

All three browser reviews (`test:redesign`, `test:resources`, `test:page-themes`) accept `BROWSER_EXECUTABLE`, a native executable path. Quote paths containing spaces in your shell. Without it they keep the existing defaults: Microsoft Edge on Windows, Playwright Chromium elsewhere. `MCP_ROOT` selects the MCP checkout for the resource index and page-theme contrast helper. It defaults to `../eidova-mcp` beside this website checkout, independent of the working directory. An override accepts an absolute native directory, a relative directory, or a `file:` directory URL. Relative directories resolve from the working directory. A trailing slash is optional. Empty or malformed overrides and non-file URLs are rejected. These review-only settings do not configure the website proxy or change public setup assets. Run `npm run test:verification` for their Node regressions, including strict LF/CRLF configuration comparison.

Copy `.env.example` to a local environment file when changing the backend. For the local candidate use `MCP_PROXY_ORIGIN=http://localhost:3000`, `VITE_MCP_URL=http://localhost:3000/mcp` and `VITE_REGISTRY_ORIGIN=http://localhost:3000`. These are public build settings, not secrets.

`npm run test:redesign` needs the built website preview (default `http://127.0.0.1:5512`, overridden by `REVIEW_URL`), with its catalog/MCP proxies configured. It checks system/saved/URL appearance, typography, image loading, reflow, 200% text and Axe accessibility in 24 website views across home, resources, Docs and showcase. Original embedded component specimens are excluded from the shell's Axe check. `npm run test:resources` verifies the complete index, all filters, search/reset, metadata, no-JavaScript downloads and representative reader/preview/retry/focus behavior at three widths. See [docs/resources-review.json](docs/REVIEW.md) for the current resource review scope.

The development server proxies catalog/registry requests. Vite preview serves `dist`; deployment API destinations are in `vercel.json`. The connection UI uses the configured `/mcp` endpoint directly. Local source exposes all public tools; verify the matching hosted release after deployment.

## Maintain and deploy

From the sibling MCP checkout:

```sh
npm run sync:previews
node scripts/sync-website-themes.mjs ../eidova-website
```

Specimens are generated from real registry files, not maintained as a second component library. `src/previews/manifest.json` records source hashes. The small Vite font adapter replaces the Industrial Google font import with the same locally bundled licensed Doto font, retaining the registry source copy. Catalog generation excludes consolidated theme IDs while preserving original source packages, tokens and appearance metadata. Saved page-theme and preview links resolve to the retained theme. The navbar applies a selected palette to the homepage, Docs, Resources and Showcase, including installation controls; specimens stay isolated with their original tokens and fonts.

After building and serving the website against the local candidate API, capture the native gallery from the MCP checkout:

```powershell
$env:WEBSITE_SOURCE_DIR='../eidova-website'
$env:WEBSITE_REVIEW_URL='http://127.0.0.1:5174'
node scripts/sync-website-gallery.mjs
```

The generator accepts only a local preview, settles fonts, checks native sources and records kit/composer/CSS/image hashes in `src/family-preview-manifest.json`. Rebuild the website after capture to copy the images into `dist`. The gallery keeps one PNG for each of the three retained native specimens; image loading is lazy, with explicit dimensions and async decoding. Regenerate after specimen source or styles change.

Use the Vite Vercel preset, `npm run build` and output `dist`. Coordinate `VITE_MCP_URL`, `VITE_REGISTRY_ORIGIN`, catalog/registry rewrites and the API's `EIDOVA_WEBSITE_URL`. Follow the MCP [release and rollback sequence](https://github.com/pranav256/eidova-mcp/blob/main/docs/DEPLOYMENT.md). A Git push can trigger the existing deployment integration; confirm its result and hosted tool availability before declaring the site released.

## License

MIT. [NOTICE.md](NOTICE.md) lists the component registry, embedded Tabler SVG and font notices. Served copies are under `public/licenses`.

The resource library retains all 784 source packages in 719 compact browse rows. Exact preview and companion-file duplicates share a row, with alternate instructions and licenses under Details. Choose **Read files** to inspect the main document, companions, source and licenses in a keyboard-accessible dialog. Text stays literal, HTML previews are sandboxed, images/audio/video can be previewed, and downloads retain original bytes. **Copy agent prompt** connects the selected resource to the MCP's `read-resource` tool; **Agent instructions** offers manual copy. Failed requests preserve selection and offer retry.

The generated index is `src/resource-catalog.json`; regenerate through the MCP repository's `resources:import` command. The reader uses `/api/resources/:kind/:id`, attachment downloads and `/api/resources/license` through the same-origin proxy. Deploy the matching MCP before this website. All suitable bundled design systems also appear in the unified theme catalog. Their React kits use a shared component scaffold with source tokens; original HTML and license files remain available. [Resource review evidence](docs/full-library-review.json) records the source hashes, responsive checks and documented rule adjudications.
