# Eidova

[![Eidova. Build websites worth looking at.](public/social.png)](https://eidova.129.225.71.234.sslip.io/)

[Browse the catalog](https://eidova.129.225.71.234.sslip.io/themes) · [Open the playground](https://eidova.129.225.71.234.sslip.io/playground) · [Connect your agent](https://eidova.129.225.71.234.sslip.io/setup) · [Read the manual](https://eidova.129.225.71.234.sslip.io/docs)

Eidova gives coding agents working websites to learn from. Pick a design, open its source, and tell your agent which parts matter for the page you're building. You can try the layout on Eidova itself before changing anything in your project.

## Try one design

Open [Kami](https://eidova.129.225.71.234.sslip.io/themes/kami). Its example, *Between Lines*, is a small journal about translation. The opening spread puts two versions of a passage side by side. Readers can build a reading list from the article index.

[Apply Kami to the catalog](https://eidova.129.225.71.234.sslip.io/themes?theme=kami&mode=light) to see how the same typography and page structure work with different content. Open the [source directory](public/theme-assets/kami) to compare the journal with the styles Eidova uses.

When you ask your agent to adapt a design, tell it what to keep.

> Use Kami's facing pages for our translation notes. Keep our article URLs and search. At phone width, put each translation immediately below its original. Check the reading order with the keyboard.

## Find the right source

| What you need | Where to look | What you'll find |
| --- | --- | --- |
| A complete website | [Themes](https://eidova.129.225.71.234.sslip.io/themes) | A working example, design notes, source files and a versioned archive |
| A layout to try on Eidova | [Playground](https://eidova.129.225.71.234.sslip.io/playground) | An isolated preview and a way to apply the design across the site |
| An earlier template, font notice or reference file | [Resources](https://eidova.129.225.71.234.sslip.io/resources) | The retained package, its companion files and license information |

The catalog has 452 designs, drawn from 391 website entries and 61 design systems. The resource library counts 1,174 packages separately. A retained template can share an ID with a current website and still contain different files. Use the revision in the website manifest to reproduce a particular download.

## Connect a coding agent

Add `https://eidova.129.225.71.234.sslip.io/mcp` as a Streamable HTTP server in your MCP client. The [setup page](https://eidova.129.225.71.234.sslip.io/setup) gives you the configuration for your client. Merge the entry into your existing settings so your other servers stay connected.

[Codex](public/mcp-config/codex.toml) · [Claude Code](public/mcp-config/claude-code.json) · [OpenCode](public/mcp-config/opencode.json) · [Cursor](public/mcp-config/cursor.json) · [VS Code](public/mcp-config/vscode.json)

Ask the agent to call `find-website-theme` with `kami` and retrieve the result with `get-website-theme`. Look for *Between Lines* and links to its files. The [starter instructions](public/AGENTS.md) describe how to work with those files. [llms.txt](public/llms.txt) indexes the public documentation.

## Run the website

Use Node.js 24 and the committed npm lockfile. From this repository, run the following commands.

```sh
npm ci
npm run dev
```

Open [the local site](http://127.0.0.1:5173). The Next.js app serves the catalog, original previews and archives from this checkout. The resource reader and registry use the hosted MCP service by default.

To work against a local service on port 3000, copy [.env.example](.env.example) to `.env.local` and set both values before starting or building Next.js.

```dotenv
NEXT_PUBLIC_MCP_URL=http://127.0.0.1:3000/mcp
MCP_PROXY_ORIGIN=http://127.0.0.1:3000
```

The first value appears in client setup instructions. The second tells [Next.js](next.config.ts) where to forward requests. Keep credentials out of both URLs and all public files.

## Work on the site

| Change | Start in |
| --- | --- |
| Website name or logo | [src/brand.json](src/brand.json) |
| Routes, metadata or server-rendered content | [src/app](src/app) |
| Catalog filters, pagination or detail pages | [src/catalog](src/catalog) |
| Layout, appearance or font loading | [src/site-theme](src/site-theme) and [theme selection](src/lib/theme-selection.ts) |
| Public downloads or client examples | [public](public) and [the setup checks](scripts/check-agent-setup.mjs) |

A shared URL can set `?theme=kami&mode=dark`. Explicit choices override saved preferences. Use `theme=eidova-default` to reset the site. The catalog ID `default` belongs to a separate design. Preserve filters, focus and navigation when switching themes. [DESIGN.md](DESIGN.md) explains the interaction rules.

Change `name` or `logo` in `src/brand.json` to update the website identity. The logo path points to one file under `public`. The shared frame, page copy, metadata, favicon and share image use this configuration. Development and production builds also regenerate the public agent instructions and the small embedded share-image logo. Edit their templates in `src/brand` instead of editing the generated copies. Service URLs, package names, catalog IDs and original source downloads keep their existing identities.

The MCP repository owns the original sources under `content/websites/<id>`. Regenerate the matching website and service artifacts together. Keep published revision directories immutable. The per-design `manifest.json` points to the current revision. Check a download against that revision's file hashes and keep its notices with it.

## Verify a change

Stop the development server before building in the same checkout. Install Chromium once for the browser tests.

```sh
npx playwright install chromium
npm run test:unit
npm run test:browser-fixtures
npm run build
```

The build runs the catalog and TypeScript checks. For a local production walkthrough, run `npm run preview` and open [port 4173](http://127.0.0.1:4173). The [review guide](docs/REVIEW.md) covers the browser checks and their environment settings.

On Linux, [the production check](scripts/check-production.sh) starts its own copy of the finished build on port 5512, checks metadata and setup downloads, then stops it. Leave the build unchanged while it runs. CI keeps diagnostics under `.work/ci/`.

The Dockerfile builds standalone Next.js output with its public and static assets. The MCP repository's Compose configuration runs this image behind Caddy on Oracle. The legacy Vercel alias forwards existing links to Oracle. Verify the API before promoting a dependent website. The website's `/api/health` checks Next.js alone. Test the MCP connection and a resource download separately.

## License and credits

The website code uses the [MIT license](LICENSE). [NOTICE.md](NOTICE.md) and [public/licenses](public/licenses) cover bundled components, icons and fonts. Check each source package for its own terms before reusing artwork, typefaces or trademarks.

Built by [Pranav PK](https://pranav256.vercel.app) · [@pranav256](https://github.com/pranav256)
