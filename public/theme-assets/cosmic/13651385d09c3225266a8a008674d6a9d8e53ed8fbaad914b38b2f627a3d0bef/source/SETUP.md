# Run Night Assembly

This is an original static website for the Cosmic catalog identity. It has no build step, package installation, account or backend.

Serve this directory with any static web server and open index.html. One local option with Python installed is:

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Then open http://127.0.0.1:8080. Use a web server so browsers can load the bundled font files consistently. All required HTML, CSS, JavaScript, fonts, the field notes and the calendar fallback are included. Nothing requires a live MCP service.

The programme is fictional. The calendar action generates a local .ics file for the selected sample evening and reminder. The first sample is Saturday, 19 December 2026, 18:00–19:30 UTC. It sends no email, stores no personal information and makes no reservation. Without JavaScript, every section remains readable and the calendar link downloads the first sample evening.

The sky graphic is an authored geometric illustration. It is not a live sky chart or an astronomical data service. Its buttons change the highlighted object and a short observing note.

The Day reading control changes the demonstration’s reading appearance. It does not change the Artulo website’s saved appearance. artulo.css is the separate whole-site adapter for the shared Artulo content-slot runtime. Its relative font paths remain valid when the entire source directory is served from its immutable revision URL.

Read DESIGN.md for adaptation and NOTICE.txt for provenance. Include LICENSE.txt, licenses/Cosmic-Apache-2.0.txt and licenses/Inter-OFL.txt when redistributing the source.
