# Eidova website contributor instructions

This repository owns the React/Next.js public website. Use Node 24 and the committed
npm lockfile. Read DESIGN.md, relevant source and Git diff before editing. Reuse
the existing components and preserve routes, accessibility, theme/history/storage
behavior, resource IDs and original specimen fonts/tokens.

Run `npm run check` and `npm run build`; use the affected browser scripts from
package.json when UI behavior changes. Read their environment contracts first.
The sibling `../eidova-mcp` is an independent repository and service.
Keep keys out of NEXT_PUBLIC_* variables and public files. Product scope is MCP and website only; do not reintroduce a team editor.

The public [AGENTS.md starter](public/AGENTS.md), [llms.txt](public/llms.txt) and
client examples in `public/mcp-config` are consumer setup assets. Keep their URLs
consistent with the public MCP endpoint and Vercel routing.

## Website design defaults

The owner rejected the near-black/violet direction and now requests applied-site treatments for all 452 identities at the quality of the Ferrari baseline. Reuse each identity's authored composition, materials and interactions. Preserve appearance/history/storage, all choices, existing Ferrari work and hashed source bundles. Continue without workers. The owner authorized a signed commit and push of the website redesign branch on December 30, 2026. Keep production unchanged and do not deploy. Do not expose an independent font selector. Read DESIGN.md for scope.

The first-party display name and logo path are configured in `src/brand.json`. Reuse that identity in page copy, metadata and theme frames. Build hooks generate the public agent text and embedded share-image logo. Keep protocol names, service URLs, package IDs and catalog originals stable. Ferrari uses the original procedural V12 engine study, with automatic motion when reduced motion is off, direct drag and keyboard rotation, WebGPU rendering and a live WebGL2 fallback. Keep playback controls out of the artwork. Animation preferences belong in Design settings and must respect system reduced motion. Keep a matching still image for reduced motion and unavailable graphics. This work does not authorize catalog deduplication.

Start UI builds with find-design-system and retrieve the actual selected kit. Load get-ui-principle before styling and get-ux-principle before behavior. Preserve routes, drafts, error recovery, licenses and existing working changes. Before delivery run get-review-rules, review-ui-code, check-comprehension and inspect-spacing on rendered DOM, fixing critical and serious findings. Follow the dashboard review workflow for dashboards.
