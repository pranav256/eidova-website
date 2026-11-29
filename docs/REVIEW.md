# Website verification

The website provides an interactive component playground, MCP setup, original resources and documentation. Its setup contract is one connection with all 41 public tools at `/mcp`. The catalog contains 62 approved themes and three native specimens, opened with `?specimen=<id>`. The default Supabase theme keeps typography independent from palettes. Retired showcase and preview-query redirects have been removed.

## Local checks

Run `npm run check`, `npm run build` and `npm run test:agent-setup`. With a matching local API and website running, run `npm run test:redesign`, `npm run test:resources` and `npm run test:page-themes`. Set `REVIEW_URL` and `WEBSITE_EXPECTED_MCP_URL` to the origins used for that build.

The redesign suite covers 24 route/appearance/width combinations, all eight interactive components, optional fonts, five setup formats, the tool directory, system appearance, reflow, 200% text and automated accessibility checks. The resource suite covers grouped browse rows, palette links, downloads, readers, filtering and error recovery. The theme suite covers all 62 palettes in both modes, invalid-ID fallback, navigation/history/storage recovery, native specimens and HTML samples. Source and rendered checks do not certify accessibility.

From the MCP repository, `npm run review:website` reviews the current site source and `node scripts/verify-specimens.mjs` checks native specimens. The website's `npm run test:resources` covers the maintained resource reader and directory. Read each script's environment contract and use the matching local website and `/mcp` URLs. Source review is not visual approval; inspect changed screenshots and fix critical and serious findings.

Local release checks on 25 November 2026 passed both build/type checks, setup assets, all 24 redesign views, approved preview links and invalid-query handling. Fresh source, copy and rendered-spacing checks passed for the affected hero states. These results describe local source; the production API still requires a coordinated release.

## Design evidence

The reviewer-evidence update adds source/geometry/human-review guidance, named browser
capture steps and profile labels from actual discovery. The 25 November local gate
passed 24 route views and 48 named geometry captures at 390/1440/1728px in both
appearances. All declared geometry groups were complete; source, copy, contrast and
rendered checks had no critical or serious findings after correcting a heading/description
spacing false positive. See [the review receipt](review-evidence-review.json) for
measured findings and remaining human checks. Geometry scores are not visual approval.

The retained paper, page-theme and slider records document earlier reference measurements and design decisions. They do not approve later source changes. The full-library record preserves the catalog review and its stated limits. Original specimen fonts, tokens and licenses remain with their source files.

## Release boundary

A local pass does not establish a hosted deployment, a named client-app walkthrough, real-user research or accessibility certification. Deploy the matching API before the website, then verify live health, 41-tool discovery at `/mcp`, registry downloads and setup assets. Never describe unmeasured client timings or context usage as measured.
