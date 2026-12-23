# Paper Current

Open `index.html` directly or serve the extracted folder as static files. Keep the assets directory beside the stylesheets. No compilation or network access is needed. Choose a print from the curved index, then use the link under its notes to save the SVG. The small `downloads.js` helper enables downloads in Eidova's opaque preview without fetching files; keep its SVG payloads identical to the assets. Browsing still works without JavaScript. If your viewer opens an SVG instead, use Save As. Printing is handled by the browser.

Eidova reads the separate `eidova.css` adapter and the font paths in `manifest.json`. The adapter expects the catalog, Home, Docs, detail and Setup markup provided by Eidova. Artwork belongs to the standalone edition.

The original prints and newly written page use the included MIT terms. Keep `LICENSE`, `THIRD_PARTY_NOTICES.txt` and `licenses/` with the source. The historical dependency notices document the inherited template. The page uses local Inter and does not bundle the old React runtime or reference images.
