# Doodle — Sunday Repair Club

The inherited token file is the identity reference: cream #fff8d7, ink #1d1836, orange #ff6b00 and yellow #ffef9f. The legacy source DESIGN.md describes a different blue palette and font; those contradictory descriptions are not copied into this implementation. `original/tokens.css` stays unchanged for inspection.

The standalone opening is a community noticeboard: a full-width handwritten message, one useful joining diagram, and a prominent next-workshop note. A ruled programme replaces an interchangeable card grid. Native category radios narrow the sessions; a selected session connects directly to the preparation form. A warm packing checklist interrupts the denser programme. The final questions and direct footer finish the visit.

Typography retains the source Comic Sans MS/Trebuchet MS fallback without redistributing font binaries. Display type ranges from 40px to 96px, body copy stays near 16px, and dark purple ink supplies readable copy. Source white-on-orange action text is deliberately replaced with dark ink. Secondary text uses #4c426c rather than the source's low-contrast muted shade. These adaptation choices leave the retained source tokens unchanged.

The diagram uses exact strokes and joining geometry, not sourced photographs or a copied scene. It explains the workshop's purpose and contains no electrical repair instructions. The single reveal belongs to the generated repair card; content is already visible by default and reduced motion removes the reveal.

The Artulo adapter uses the actual header/hero/primary/secondary/footer slots. The headline spans the page; primary content and the offset supporting sheet form an asymmetric spread; catalog cards become ruled rows. The footer has a wide statement, compact navigation headings in three columns, and metadata below, over warm yellow. At 928px it recomposes into one reading column. It preserves genuine content, links, form state and business logic. Theme selectors stay scoped to data-site-theme=doodle.

The header artwork is decorative: its wrapper is aria-hidden and has no links or controls, while the complete labeled featured collection remains below it. The adapter displays one uncropped screenshot per column and removes the unused stacked copies from layout. Its container sizes to those images, so the crop is not used to hide functional content or a stack taller than its viewport.

The repair card uses minmax(0,1fr) so its fields can shrink to fit a phone. The native picker still shows long options. In the packing list, wrap each 24px checkbox in a label at least 50px high so visitors can tap anywhere on the row. On phones, place the club statement above the footer links.

The club page uses light paper. On Artulo, readers can also choose dark mode or follow their device setting. When you add a workshop, name the items visitors can bring and list any spare parts they should pack. Keep the orange notes short enough to scan while packing.
