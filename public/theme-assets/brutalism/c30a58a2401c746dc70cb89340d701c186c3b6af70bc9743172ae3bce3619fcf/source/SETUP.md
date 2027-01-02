# Run Public Matter

Serve this directory with an existing static web server. With Python installed:

```sh
python -m http.server 5774 --bind 127.0.0.1
```

Open http://127.0.0.1:5774/ . No install, build, account, remote font, asset provider or backend is required. The source entrypoint is index.html; styles.css, brutalism-tokens.css, script.js and assets/ must stay together. Files work as static source; use a local server for browser origin and storage behavior.

All content and six poster artworks are original demonstration material. No real event is advertised. Download SVG saves an actual editable artwork. Print sample opens the browser print dialog; printer margins, scaling and output are controlled by that dialog. An isolated preview can block printing or downloads; open the standalone website or download the source package to perform those actions.

Search words, category and shortlist filtering live in the URL. The shortlist is stored only in this browser under public-matter-shortlist-v1. With storage blocked it continues in memory and reports that it will not persist. Clearing filters does not clear saved posters. With JavaScript, native download links prepare local Blob URLs from the exact SVG payloads retained in script.js without fetching from the sandbox. If you edit an assets/*.svg file, update its matching posterSources payload and verify the bytes match. Without JavaScript all six artwork links remain available; the browser may open an SVG instead of downloading it, so use Save As or print from the artwork view.

Use artulo.css only through Artulo's selected-theme loader and its declared site-theme-frame slot contract. It preserves actual Artulo product content and behavior; it does not place the fictional archive into Artulo. Font stacks use the retained Brutalism system fonts; no font binaries or font redistribution rights are bundled.

Before delivery, test search, category, empty/reset, shortlist save/remove/filter/refresh, browser Back, inline detail keyboard operation, all SVG downloads, print-preview constraints, narrow reflow and 200% text. Test the Artulo adapter on Home, catalog, detail, Docs, setup and resource pages in both appearances. Source and integrity checks do not establish rendered acceptance. Current capture status is recorded in the versioned catalog.
