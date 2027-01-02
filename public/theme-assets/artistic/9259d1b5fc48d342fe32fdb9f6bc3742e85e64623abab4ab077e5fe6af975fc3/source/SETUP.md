# Run Marlow Works

This is the original complete Artistic website showcase. Serve this directory with any static web server, for example `python -m http.server 8080` with Python 3 installed, then open http://127.0.0.1:8080. No project installation, build step, live MCP request or API key is required. The website uses only local HTML/CSS/JavaScript and inline original SVG.

The workshop filters, native reservation dialog, place selector, total and form validation work locally. Saving a place shows an explicit preview-only result. It creates no booking, sends no personal information and takes no payment. Session titles, prices, venue, programme and studio are fictional demonstration content. Replace them and implement real availability/payment/privacy workflows before using the site as a real service.

`artulo.css` is a separate structural adapter for Artulo's shared content slots. It is scoped to `[data-site-theme="artistic"]`; the versioned source pipeline produces the selected CSS URL. It changes the real website's composition without copying fictional studio content into Artulo. The adapter supports light, dark and system appearances.

The system-font stack avoids shipping proprietary font binaries. All inline artwork is original. Keep LICENSE and UPSTREAM-LICENSE with redistributed source. Read DESIGN.md for composition and adaptation guidance. Implementation exists; rendered standalone/Artulo acceptance and captures remain separate evidence gates.
