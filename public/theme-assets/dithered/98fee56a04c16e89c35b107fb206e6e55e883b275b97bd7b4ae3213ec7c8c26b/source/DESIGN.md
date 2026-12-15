# Dithered: Low Tide

## Idea and composition

Treat an observation as a small printed record that stays useful on the next visit. The signature is a dithered habitat transect linked to a ruled, expandable logbook. It indexes the fictional sample records; it is not a navigation map or a rendering of measured coast data.

The opening uses a two-line masthead, large Courier sentence and a compact real action facing the transect. The archive then shifts to a narrow explanation rail and a wide working index. Each record keeps its date, habitat, observation and next question together. The field-method spread changes the paper tone; the local note composer gives the visitor a usable close. A colophon carries real navigation and separate rights notices. There are no metric tiles, logo walls, social proof or disconnected decorative controls.

## Retained source and typography

The authoritative source token file uses paper `#fff4cf`, sheet `#fffaf0`, warm field `#ffdca8`, ink `#2a1810`, rust `#d24b1f` and rule `#d9aa7a`. Preserve that character. Source `DESIGN.md` also contains generic blue/violet and Open Sans/Space Grotesk prose inconsistent with the exact token file; it was not used as a competing palette.

Use Courier New or a system monospace font for headings and dates. The site serves Inter locally in weights 400 and 600 for text and controls under its Open Font License (OFL). Body text starts at 16px. Let headings wrap naturally. Reserve rust for illustrations and use the deeper #983316 for actions. On warm charcoal paper, use light cream for text and peach for actions.

## Behavior and accessibility

Records are native `details/summary`, available without script. Filters progressively enable and expose the result count in a polite status. Deep record fragments reveal the linked record and clear incompatible filters. The note form enables only after its handlers attach, preventing an accidental unhandled submission. It validates native required/minlength constraints, preserves draft text, and starts an honest local UTF-8 download. Unavailable storage degrades to the visible editor and export. A nonempty clear or replacement needs confirmation.

Keep one h1, a clear heading order, explicit labels and a skip link. Give controls at least 44px of space to tap and show a 3px focus ring as soon as they receive keyboard focus. Keep links working when readers open the files locally. Make every detail available without hovering. The reduced motion setting disables animations and transitions.

When a field note needs a correction, keep the draft visible and tell the reader which field to change.

## Responsive and structural adaptation

Wide screens give the cover two unequal columns and place a reading rail beside the records. At 62rem the cover and records each switch to a single column. At 36rem the dates and reading area reflow and the form actions stack. Keep every record, field note and rights notice available on phones.

For real Eidova content, `eidova.css` uses foundation `editorial` plus a theme-specific composition. Header and selection controls become a ruled masthead. The hero becomes a printed cover beside a compact collection/index; secondary content spans the folio. Home screenshots lose the tilted wall and become a framed proof strip. Featured entries become ledger rows; catalog cards become two columns of ruled records; connected pages and footer use the same geometry. At narrow widths the structure stacks and the existing mobile menu remains the navigation owner. All business state and underlying content remain with Eidova.

## Adapting the habitat diagram

`assets/transect.svg` is a newly authored diagram of sample record relationships. Its labels and caption identify it as illustrative; no external photograph or scientific measurement is implied. Original source tokens, Apache terms and Inter fonts/OFL are declared individually in the manifest. Preserve each notice.

Each place listed below the diagram links to a logbook entry. For example, “Jetty steps” opens “Under the jetty steps”. When you rename a place, update the drawing, image description and link text together. Keep the link pointed at the matching record.
