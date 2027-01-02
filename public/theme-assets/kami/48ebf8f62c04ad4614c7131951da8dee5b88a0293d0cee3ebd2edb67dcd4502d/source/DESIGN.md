# Kami: Between Lines

Between Lines is an original fictional journal of translation and small editions. It retains Kami’s paper and ink character while giving it a distinct, complete editorial composition. Its main task is reading an issue; the secondary task is assembling a short reading route from the same articles.

## Composition

The masthead occupies three unequal columns: title, publication description and issue navigation. A large serif issue title sits beside a compact contents slip. The authored language proof spans the page and compares three original English renderings with different emphasis. This is editorial content rather than decorative imagery.

The opening essay uses an author rail beside a readable 64-character column. The rest of the issue becomes an index of native article disclosures, each with a type, reading time and full original text. A two-column reading-route desk closes the issue before the editorial statement and colophon. Its generated list has a selectable text fallback as well as a browser-controlled download, so the local task remains useful inside a restricted preview.

At narrow widths the author rail becomes an inline byline, the contents slip compresses to the issue/date, the article index uses a title and open indicator, and the reading-route form stacks. No content depends on hover. The full reading content remains available without JavaScript; only filtering and generated reading lists need it.

The three-column proof switches to an independently authored stacked SVG at narrow widths, preserving sentence readability rather than shrinking the desktop graphic.

## Typography and materials

The journal uses the first available font in this order. It starts with Charter, then tries Georgia, Palatino, Times New Roman and the device’s default serif. The package includes no font files. Allow space for titles to wrap differently across devices. Display type uses normal weight, no synthetic bold or italic, and a maximum 6rem size. Body text is 1.0625rem with a 1.55 line height.

Paper is `#f5f4ed`, the raised page is `#faf9f5`, ink is `#141413`, secondary ink is `#504e49`, and the only chromatic accent is `#1b365d`. Thin full rules express editorial grouping. There are no gradients, photographic rights assumptions, glass effects or hard shadows.

The SVG is a facing-page proof, explicitly labeled as an original editorial exercise. It compares three newly authored sentences and marks action, omission and duration. No copyrighted quotation is reproduced. All editorial scenarios and contributors are fictional and authored for this specimen.

## Artulo structural adapter

`artulo.css` scopes every rule to `[data-site-theme='kami']`. It transforms the real Artulo masthead into an issue-like horizontal identity, gives navigation a print index rhythm, places website controls below a divider, lays main content beside a reading rail, presents the catalog as a two-column editorial source index, and reshapes the footer as a colophon. Home, catalog, details, Docs, setup and resources keep their actual content and actions.

Kami builds on the editorial layout. Use the side column for a short author note or reading links. When the columns stack, keep the note close to the passage it introduces.

Light mode preserves the native paper palette. Dark mode is a warm charcoal adaptation with pale ink and a readable blue accent. System mode follows the system preference. Reduced motion disables nonessential transitions and smooth scrolling. The adapter imports no other entry or font and never substitutes fictional journal text into Artulo.

## Adaptation

Replace the issue content and article metadata together. Keep the reading route derived from actual available articles and label its timing estimates. Use an explicit local result when no backend exists. Preserve the frame’s no-script reading path, native disclosure semantics, full source notices and visible keyboard focus.

Read `LICENSE.txt` for newly authored work. The Kami identity and its original documentation are credited in the manifest. This package does not redistribute upstream font or image assets.
