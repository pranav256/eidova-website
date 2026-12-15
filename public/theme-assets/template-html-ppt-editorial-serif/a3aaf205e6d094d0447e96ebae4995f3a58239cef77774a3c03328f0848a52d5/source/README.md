# Common Measure — Editorial Serif

A complete fictional independent-press website. It includes six original books, readable extracts, catalogue search and subject filters, local reading-desk persistence, list download, system/light/dark appearance, keyboard controls and no-script reading.

Serve this directory with any static HTTP server. If you have Python 3 installed, open a terminal in this directory. Run `python -m http.server 5187 --bind 127.0.0.1` and open `http://127.0.0.1:5187`. No dependency installation or build is required. Static hosting must serve the CSS, script, SVG, TTF and notice files with their original relative paths.

All publications, names and writing are fictional demonstration material. No purchase, booking, message or newsletter is sent. The desk uses `common-measure-reading-desk-v1` in local storage and falls back to in-memory state when storage is unavailable. The appearance preference uses a separate key. A saved desk is never included in network requests or generated source.

Unreadable or wrongly shaped desk records show a recovery warning; partial records retain known publications and explain what could not be restored. Loading never rewrites the stored record. An explicit add, remove or clear saves the current list. Clear remains available for an unreadable record or failed clear even when the in-memory desk is empty. If saving an empty list fails, only the desk key is removed as a fallback; if removal also fails, the old bytes remain and the status warns that saved publications may return after reload. Other browser storage is untouched.

The source manifest declares every shipped file. The Eidova pipeline computes its revision from exact source bytes and produces the matching archive, resource manifest, public source and adapter paths. Do not edit generated artifact directories or fabricate screenshot receipts. `site-theme.css` is the structural Eidova adapter; it expects the shared `SiteThemeFrame` slots and genuine product markup. It is separate from the fictional standalone content.

The original theme identity is **Editorial Serif** (`template-html-ppt-editorial-serif`). Adapt this website by replacing all fictional content with your own material, preserving extract navigation and truthful local-demo boundaries. Retain separate font and source notices when redistributing.

Implementation is supplied for internal rendered review. Screenshots, interaction receipts, rendered spacing, independent visual critique and field performance are not established by these source files alone.
