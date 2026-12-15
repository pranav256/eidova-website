# Mill Lane Seed Exchange

The `draft-aster-botanics` theme uses the visual language of a printed seed packet to help a visitor compare three flowers and remember two lot numbers.

## Concept

Mill Lane is a fictional neighborhood seed table hosted in a reading room. The drawings show the leaf shapes and flower heads. A grower’s observation tells the visitor whether the plant might suit a window box, a path or a fence. The first round allows two packets per visitor, so each choice updates a short list for the trip.

The date, location, seed counts and grower quotations belong to this fictional event. The list stays in the document and does not reserve stock.

## Structure

- Compact wordmark and three anchors: Packets, Swap day, My list.
- Issue-like heading with date, location and table number.
- Large specimen plate with three bespoke SVGs, each identified as F01–F03.
- A ruled packet register with expandable grower notes.
- A two-choice list state with a clear limit, disabled third choice, generated text area and clear action.
- Swap-day guidance for access, timing, seed labeling and participation without a donation.

The Eidova adapter places navigation below the masthead. Home pairs its introduction with the live theme wall. On wide screens, the catalog and Resources keep filters in a left column, while Docs pairs its section directory with the manual. Theme details and setup put the main instructions beside a separate action column. Playground pairs its chooser with the selected preview. The footer separates the product description from three navigation groups. Narrow screens return to source order. All actions and product content come from Eidova.

## Materials and tokens

Retained from `content/eidova/design-templates/draft-aster-botanics/theme-lab/kit/aster-botanics.css`:

- light paper `#f5f3ec`, surface `#fdfbf4`, olive ink `#1e2a20`, muted `#596257`, clay `#93442f`, rule `#727c6d`;
- dark ink-green `#151a15`, surface `#1b221b`, cream `#f4f0e6`, muted `#b9c1b1`, clay `#d77758`, rule `#64715e`;
- Inter 400/500/600 from the retained source package, with the separate SIL notice preserved;
- no gradient, glass surface, decorative shadow or timed cycling.

## Artwork

`assets/nasturtium.svg`, `assets/calendula.svg` and `assets/cosmos.svg` are original inline SVG drawings made for this seed exchange. They are local, small, inspectable and include accessible titles. The HTML supplies meaningful alt text. They are not copied reference media.

## Interaction contract

Checkboxes are native and labeled. At most two can be selected. The selected plate gains a clay outline; the third unselected packet is disabled at the limit. The list updates through a polite status region, exposes a readonly copyable textarea, and clears choices while restoring focus to the first packet. `prefers-reduced-motion` removes plate transitions. No data leaves the page.

## Source limits

The retained [Aster Botanics reference by Ludovic Losco](https://recent.design/i/8s35cu1-grids-make-everything-easier) is documented through a supplied poster and sampled video frames. This exchange uses the warm paper, restrained clay, fine orbit and Inter typography recorded in `design://eidova/design-templates/draft-aster-botanics`. All illustrations and text are original. The upstream notices document the retained package, including historical components. The exchange uses native HTML controls and the Inter binaries under their separate SIL Open Font License.
