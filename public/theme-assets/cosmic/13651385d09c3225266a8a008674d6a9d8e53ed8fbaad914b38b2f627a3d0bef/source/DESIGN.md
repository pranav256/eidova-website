# Cosmic — Night Assembly

Night Assembly is an original demonstration of a public observatory programme. It keeps Cosmic’s retained near-black ground, violet actions, Inter typography and generous rounded controls. The original composition, copy, sky geometry, interactions and Artulo adapter were authored for this overhaul with AI assistance.

The first view pairs a large, short invitation with a circular observing diagram. The diagram’s target selection changes both its highlight and a written observing note. The programme uses native radio rows, a compact calendar action and clearly labelled UTC times. The field guide uses readable disclosures, followed by practical visit preparation. There is no account creation or invented visitor testimony.

The original packaged tokens.css is retained byte for byte as cosmic-tokens.css. Its actual Inter and violet declarations are authoritative for this adaptation. The older bundle DESIGN.md mentions unrelated white/blue colors and Audiowide; those statements conflict with the packaged tokens and are not copied into this implementation.

Keep the original pixel values in the imported stylesheet. Use styles.css to set sizes, corner radii and spacing in rem units. These match the original dimensions at a browser default of 16px and grow when readers increase their default text size.

## Composition and materials

- Page: #070711; supporting surfaces: #111126 and #1e1540; foreground: #f8f7ff; accent: #c084fc with #13051f action text. Secondary copy uses #d6ccff, with #9d8ad4 reserved for compact metadata on the dark ground.
- Inter 400 and 600 are self-hosted with their original SIL Open Font License. Inter is retained because it is the catalog theme’s actual source face. No unrelated display font is substituted.
- Desktop: two unequal opening columns, followed by a schedule and a smaller calendar surface. Lower content alternates a large text anchor and reading content. Mobile: a deliberate single reading sequence, full-size controls, then the diagram.
- The sky illustration is exact vector geometry with labelled compass directions and explicit illustrative status. It is original and contains no photographic or third-party imagery.
- Motion is limited to native smooth anchor scrolling, disabled for reduced motion. No timed cycling, autoplay or hidden entrance state exists.

## Artulo adapter

In artulo.css, a centred three-part masthead sits above a full-width row of appearance controls. A short, wide hero opens the twelve-column grid. Rules separate source and catalog sections, images have rounded corners, and the footer spans the page.

The layout applies to Home, catalog, details, Docs, setup, Resources and Playground. Each page keeps its Artulo content. Night Assembly’s fictional copy appears only in the standalone site.

Use layout=atlas only as a foundation. The per-entry CSS owns the final composition and controls; the layout name does not establish a finished or distinct adapter by itself. No JavaScript module is required. The website runtime keeps the same slot children when the adapter changes, so page drafts and product behavior remain owned by Artulo.

The light appearance uses a cool violet paper (#f7f5ff), dark ink (#211536) and a darker violet action (#7135a4). The system appearance follows the operating system. Keep the action/text pairs together when adapting either appearance.

## Choosing an evening

Standalone links and disclosure summaries have a minimum 2.75rem interactive height. Summaries retain the browser’s native disclosure marker, balanced zero horizontal padding and vertical padding for a full-size target.

Visitors can choose an evening by selecting its date, title, description or time. Keep these details together in one full-width label linked to the radio button. Give each evening its own row and keep keyboard focus visible on the button.

In the desktop footer, align the wordmark link, source notes and navigation along the top. Let the notes wrap without stretching the wordmark.

## Adapting the calendar

The observatory and its programme are fictional. Downloading a reminder saves a calendar file and makes no reservation.

When you replace an evening in index.html, use its radio button value to find the matching entry in script.js. For example, the first evening uses “moon”. Update the event name, start time, end time and venue together. Use Coordinated Universal Time for both the programme and the calendar file.

Without JavaScript, the download offers the first evening with a reminder 30 minutes beforehand. Update night-assembly.ics whenever that evening changes.
