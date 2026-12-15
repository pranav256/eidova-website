# Eidova website

Eidova gives coding agents website blueprints, reference research, design resources and review tools. The agent implements and renders the website in the user's project. The public website uses Next.js App Router with TypeScript: Home explains the workflow, /themes provides a paginated catalog and canonical theme details, /playground previews websites, /setup connects a client, /docs contains the manual and /resources contains the retained source library.

The website uses one complete MCP connection at https://eidova-mcp.vercel.app/mcp. Public setup assets are [AGENTS.md](public/AGENTS.md), [llms.txt](public/llms.txt) and client examples in [mcp-config](public/mcp-config). Merge project instructions and configs into existing files. The sibling [MCP deployment guide](../eidova-mcp/docs/DEPLOYMENT.md) describes environment overrides and rollout order.

For OpenCode V2, run `opencode mcp add eidova --url https://eidova-mcp.vercel.app/mcp` from your project, or merge the [HTTP example](public/mcp-config/opencode.json) into opencode.json(c) under `mcp.servers`. Add `--global` when you want every project to use the connection. The [local stdio example](public/mcp-config/opencode-stdio.json) starts the reviewed installed package; replace its example path while keeping the path with spaces in one argument. Check `opencode mcp list`; if sign-in is requested, open `/mcps` in OpenCode. These files describe configuration; they do not prove a client/model walkthrough. The [current official MCP guide](https://opencode.ai/docs/mcp-servers) documents the V2 format.

The visible setup selector includes OpenCode and copies the current V2 HTTP configuration using the selected endpoint. Home and Docs share src/showcase-data.json; its 46 public tools come from anonymous MCP discovery. Local stdio and workspace owners also receive `set-team-rules` (47 tools). Refresh this directory from the MCP checkout with `node --import tsx scripts/sync-website-tools.ts`. This is a source inventory, not proof that a deployed service exposes the same revision.

## Themes and public content

The catalog preserves **452 identities**: 391 website entries and 61 systems. The overhaul replaces each with an original complete website and a structural Eidova adapter. Catalog inclusion is an identity count, not a claim that every replacement, screenshot or rendered review is complete. Detail pages expose the available source, design guidance, provenance and implementation status.

Appearance follows the system unless a saved or shared choice overrides it. Shared URLs use ?theme=<id> and ?mode=system|light|dark; saved choices use eidova-site-appearance-v1. The explicit theme=eidova-default sentinel restores Eidova Atlas. The catalog entry whose ID is default remains a separate identity. Applying a theme preserves page content and actions. Ordinary HTML links keep clean content URLs; interaction adds the current selection so navigation also works with storage blocked.

Home, documentation, setup, resource results, theme listings and theme details contain useful server-rendered HTML. Client islands handle setup copying, website appearance, isolated previews and selected resource readers. Theme appearance parameters do not change Home or Docs canonical identity. Each /themes/<id> detail and meaningful listing page has its own canonical URL and sitemap membership.

Original website source lives in the sibling MCP repository under content/websites/<id>. Its versioned pipeline publishes matching /theme-assets/<id>/<revision>/source files, source.tar.gz, manifest metadata and revision-specific captures. The per-ID manifest pointer revalidates; full revision paths are immutable. Public generated previews and downloads do not require a running MCP service. Direct source documents retain an opaque sandbox, restricted content security policy and no-referrer policy.

## Original resources

The local resource library contains **1,174 source packages**: the 948-package reference baseline and 226 authored Theme-Lab themes approved for catalog inclusion. The resource library’s **391 full-page themes** include those authored themes and 165 reference directions. Use Resources to preview them. The separate website catalog exposes 452 entries through `find-website-theme` and `get-website-theme`. Package licenses do not establish redistribution rights for third-party fonts, images or trademarks. Exact reference duplicates share a browse row; source instructions and licenses remain available under Details.

/resources starts with 16 grouped entries. Server-side search and type filters reset the limit; Show more adds 16, and Show all is explicit. Readers support literal source, companion files, sandboxed HTML and media previews, byte counts, optional digest checks, retry and keyboard focus return. ?resource=<id>&resource-kind=<kind> opens a source reader directly; add view=preview for its preview. Plain download links also work without JavaScript. Retained resources use the MCP resource API, separately from the new static original-website artifacts.

The generated resource index is src/resource-catalog.json. Regenerate it through the MCP repository's resources:import command. Requests use /api/resources/:kind/:id, attachment routes, /api/resources/license and /api/resource-previews through the same-origin proxy. Keep resource IDs, source/license bytes and preview isolation intact. See the [bundled library guide](../eidova-mcp/docs/BUNDLED-RESOURCES.md).

## Develop and verify

Use Node **24** and the committed lockfile:

```sh
npm ci
npm run dev
npm run check
npm run test:unit
npm run build
npm run start -- --port 5512
```

Development uses http://127.0.0.1:5173. npm run preview serves a production build on port 4173. /api/health is a readiness endpoint for the website and does not call the MCP. The main coordinator serializes production builds and browser checks during parallel work.

`npm run test:unit` uses this repository's pinned tsx runner to execute the three catalog test files and theme-selection runtime tests. It does not require the sibling MCP checkout or start a browser/server. CI runs it alongside the source policy/navigation checks before building; the live metadata, setup and rendered browser gates remain separate.

CI builds once, then `bash scripts/check-production.sh` starts the exact installed Next pin, verifies the served health/build ID, runs the native metadata/setup gates and terminates only its own server PID. It refuses an occupied5512 port. Stdout, stderr and the readiness receipt are retained under .work/ci and uploaded even after gate failure. This lifecycle is for an available build and free port; do not invoke it against another owner's frozen preview.

With the stable production server running, set REVIEW_URL to its origin and run `npm run test:metadata` plus `npm run test:agent-setup`. These checks fetch native responses, detect a Next production build, inspect useful server HTML/canonical metadata and verify exact served setup bytes. They do not read legacy build artifacts and do not start a server. WEBSITE_EXPECTED_CANONICAL_ORIGIN defaults to https://eidova.vercel.app; WEBSITE_EXPECTED_BUILD_ID optionally pins the served build. Read [docs/REVIEW.md](docs/REVIEW.md) for coverage and remaining browser gates. Browser scripts use REVIEW_URL and BROWSER_EXECUTABLE; WEBSITE_EXPECTED_MCP_URL must match NEXT_PUBLIC_MCP_URL. MCP_ROOT selects the sibling MCP checkout.

The root Vite config, HTML entrypoint and Vite dependencies have been removed. Next uses src/app, next.config.ts and the PostCSS pipeline. Retained source harnesses still need the narrow ambient declarations in src/vite-env.d.ts; that file does not import Vite. The resource review uses REVIEW_URL and requires a Next production build. Some inherited browser scripts still target the earlier specimen architecture; their assertions need native-route coverage before they can establish migration readiness. Keep the source/license fixtures they exercise.

To use a local API, copy .env.example to .env.local and set MCP_PROXY_ORIGIN=http://127.0.0.1:<service-port> plus NEXT_PUBLIC_MCP_URL=http://127.0.0.1:<service-port>/mcp. The proxy setting is server-only; NEXT_PUBLIC_* values are public build settings. Keep credentials out of public variables and files.

## Maintain and deploy

The API and website are independent repositories. From the sibling MCP checkout, run:

```sh
npm run sync:previews
node scripts/sync-website-themes.mjs ../eidova-website
```

The retained specimen source and src/previews/manifest.json preserve registry hashes and license history. They are separate from the new original-website pipeline. Keep original packages and notices intact during cleanup. Similarity is a review signal, and catalog scope remains all 452 identities.

Use Vercel's Next.js preset and npm run build. Next owns native routes and metadata; next.config.ts owns the MCP/resource/registry proxy and public artifact security headers. Coordinate the API endpoint and EIDOVA_WEBSITE_URL. A local migration is not a deployment. A Git push can trigger deployment; verify the matching commit's CI, live health, discovery, source downloads and rendered journeys before declaring a release.

## License

MIT. [NOTICE.md](NOTICE.md) lists component, icon and font notices. Served notices live under public/licenses. Original resource licenses and external build or generation requirements remain with their source files.

## Author

Built by **Pranav PK** (`@pranav256`) — [Portfolio](https://pranav256.vercel.app) · [GitHub](https://github.com/pranav256)

