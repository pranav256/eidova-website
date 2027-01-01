# Artulo website contributor instructions

This repository owns the React/Next.js public website. Use Node 24 and the committed
npm lockfile. Read DESIGN.md, relevant source and Git diff before editing. Reuse
the existing components and preserve routes, accessibility, theme/history/storage
behavior, resource IDs and original specimen fonts/tokens.

Run `npm run check` and `npm run build`; use the affected browser scripts from
package.json when UI behavior changes. Read their environment contracts first.
The sibling `../artulo-mcp` is an independent repository and service.
Keep keys out of NEXT_PUBLIC_* variables and public files. Product scope is MCP and website only; do not reintroduce a team editor.

The public [AGENTS.md starter](public/AGENTS.md), [llms.txt](public/llms.txt) and
client examples in `public/mcp-config` are consumer setup assets. Keep their URLs
consistent with the public Oracle MCP endpoint and Caddy routing.

## Website design defaults

Use the Artulo glass palette documented in the website DESIGN.md, with navy dark surfaces, ivory light surfaces and lilac actions on the existing accessible React/Radix controls. Preserve each catalog theme's declared typography on the site and in playground previews; do not expose an independent font selector, and load only the font files required by the active theme. Follow system appearance by default while preserving explicit URL and saved choices. Keep unrelated products and original specimens faithful to their own systems.

Start UI builds with find-design-system and retrieve the actual selected kit. Load get-ui-principle before styling and get-ux-principle before behavior. Preserve routes, drafts, error recovery, licenses and existing working changes. Before delivery run get-review-rules, review-ui-code, check-comprehension and inspect-spacing on rendered DOM, fixing critical and serious findings. Follow the dashboard review workflow for dashboards.
