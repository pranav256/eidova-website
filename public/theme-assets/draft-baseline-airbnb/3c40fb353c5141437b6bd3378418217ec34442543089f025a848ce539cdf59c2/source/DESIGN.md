# Turnpiece Studio design guide

The visitor wants a piece to reach a particular size after firing. Show the finished forms, then put their intended measurements next to a test-bar calculation. Keep the last making card independent from the editable draft. The calculation divides by the retained length ratio; adding the shrinkage percentage would undersize the piece.

Measurements use 0.1 mm steps. Validate and convert them to integer tenths, then round each wet guide up once using `ceil(targetTenths × wetTenths / (10 × firedTenths))`. This keeps an exact 55 mm guide at 55 mm while genuinely fractional guides still round up. Display and making-card text share that result; do not round a floating retained-ratio calculation instead.

## Making desk and artwork

The form choices lead to an editable measurement draft and an independent calculated card. The coral action calculates wet dimensions from a measured test bar. The card records the selected form, fired target, test-bar measurements and rounded wet guide. Editing or resetting the draft preserves that record; only another valid calculation replaces it. There is no session calendar, price, seat selection or booking confirmation.

Three original SVGs use the same 10 to 7 frame. Cobalt handles distinguish the cups, clay ridges show the vase technique and a brushed pattern identifies the serving dishes. Each drawing has a separate silhouette and setting. Form selection supplies editable example dimensions; it does not select a class or reserve anything. The making desk uses two columns for draft and calculated card on wide screens and stacks them below 50rem. Below 43rem the form cards and measurement fields become single columns. A valid result updates the live status without moving focus; invalid input focuses the error and preserves the previous card.

## Material and typography

The source direction comes from `design://artulo/design-templates/draft-baseline-airbnb` and the Open Design Airbnb system. The light version uses a white canvas, dark ink, light dividing lines and coral `#ff385c`. Dark ink on the coral action follows the retained action override. Rounded controls and generous image corners group each choice. The system dark appearance uses the catalog’s adapted neutral tones. The type stack tries Airbnb Cereal VF and Circular locally, then the system sans-serif. No proprietary font, logo, booking service or listing image is bundled.

## Artulo appearance

On wide screens a centered navigation row sits between the wordmark and connection action. Home stacks its headline, theme wall and a three-column gallery with artwork above each description. The catalog places its search form above a responsive grid. Resources uses a grid of grouped packages. Detail and setup pages pair the main column with a separate action panel. Docs puts the directory above the manual. Playground places the chooser before the preview. The footer groups three sets of links under one statement. At tablet widths navigation gets its own row. Phones use the existing menu and stack the footer groups.

Artulo keeps its own links, theme selection, readers and setup actions. The clay-size task belongs to the standalone planner. The host adapter is retained byte-for-byte by this task. `LICENSE.txt` covers the authored work. The retained MIT and Open Design notices are separate. Historical dependency notices accompany the retained attribution record. This standalone uses native controls and no third-party runtime. The planner revision is AI-assisted original implementation and copy, not a claim of upstream authorship.
