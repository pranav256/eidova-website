# Website verification

The website provides an interactive component playground, MCP setup, original resources and documentation. Its setup contract is one connection with all 45 public tools at `/mcp`. The component catalog contains 62 approved themes and three native specimens, opened with `?specimen=<id>`. The resource library separately contains 165 standalone website themes. The default Mistral AI theme keeps typography independent from palettes. Retired showcase and preview-query redirects have been removed.

## Local checks

Run `npm run check`, `npm run build` and `npm run test:agent-setup`. With a matching local API and website running, run `npm run test:redesign`, `npm run test:resources` and `npm run test:page-themes`. Set `REVIEW_URL` and `WEBSITE_EXPECTED_MCP_URL` to the origins used for that build.

The redesign suite covers 24 route/appearance/width combinations, all eight interactive components, optional fonts, five setup formats, the tool directory, system appearance, reflow, 200% text and automated accessibility checks. The resource suite covers grouped browse rows, palette links, downloads, readers, filtering and error recovery. The theme suite covers all 62 palettes in both modes, invalid-ID fallback, navigation/history/storage recovery, native specimens and HTML samples. Source and rendered checks do not certify accessibility.

From the MCP repository, `npm run review:website` reviews the current site source and `node scripts/verify-specimens.mjs` checks native specimens. The website's `npm run test:resources` covers the maintained resource reader and directory. Read each script's environment contract and use the matching local website and `/mcp` URLs. Source review is not visual approval; inspect changed screenshots and fix critical and serious findings.

## Release boundary

A local pass does not establish a hosted deployment, a named client-app walkthrough, real-user research or accessibility certification. Deploy the matching API before the website, then verify live health, 45-tool discovery at `/mcp`, registry downloads and setup assets. Never describe unmeasured client timings or context usage as measured.
