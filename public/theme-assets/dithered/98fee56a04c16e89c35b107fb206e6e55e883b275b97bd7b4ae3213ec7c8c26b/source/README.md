# Low Tide / Dithered

An original complete coastal field logbook for Eidova's stable `dithered` catalog identity. All sample places, dates and observations are fictional. There is no live tide feed, shared archive or remote submission.

## Run

Open `index.html` directly in a modern browser. The page uses local CSS, scripts, SVG and font files; there is no build step, dependency install, account or key. A static HTTP server can also serve this directory unchanged. Keep the relative paths intact. URL filter updates may be unavailable under opaque/file previews; filtering and record reading still work.

## Use

- Follow the habitat key into a dated observation. Native disclosures remain readable without JavaScript.
- Search the entire record text; combine habitat and month filters. An empty result offers a working reset. Supported share parameters are `q`, `habitat`, `month` and a `#record-…` fragment.
- Start a local note from a sample habitat or write your own. Required date, habitat, vantage point and observation use native validation. Drafts stay under `eidova-dithered-field-note-v1` in this browser when storage is available; errors preserve the visible text.
- Download produces a UTF-8 plain-text file and keeps the draft. The UI reports that the download was prepared, without claiming a disk save or a remote action. Clearing a nonempty draft and replacing it from a sample require confirmation.
- Without JavaScript, every observation and the blank `field-note-template.txt` download remain available. Search and local editing are explicitly unavailable rather than decorative.
- Appearance follows the system until the visitor chooses light or dark paper. The independent preference key is `eidova-dithered-appearance-v1`. Storage failure does not prevent reading or downloading.

## Eidova adapter

`eidova.css` targets only `.site-theme-frame[data-site-theme='dithered']` and the shared slot/landmark contract. Select foundation `editorial`; include this CSS and the two declared font files through the versioned pipeline. It changes the masthead/navigation, cover-and-index page grid, retained screenshot treatment, row density, catalog grid, supporting spreads and footer. It supplies no Low Tide content to Eidova and does not duplicate routing, search or persistence logic.

The generator owns immutable revisions and public URLs. Do not manually stamp a revision into `manifest.json` or copy stale screenshots. Rendering, source-capture parity, keyboard checks and integrated whole-site review remain separate evidence gates; source validation alone is not visual approval.

## Rights

Read `NOTICE.txt`, `LICENSE`, `licenses/Dithered-Apache-2.0.txt` and `licenses/Inter-OFL.txt`. The original Dithered token file is retained byte for byte in `original/tokens.css`. Inter regular/semibold files are unmodified licensed fonts; Courier New is a system reference and is not bundled. The archive content, SVG, composition, JavaScript and adapter are new AI-assisted Eidova work. No borrowed showcase composition, testimonial, photograph or third-party brand is used.
